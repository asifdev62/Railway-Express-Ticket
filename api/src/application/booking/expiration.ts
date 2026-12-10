import * as repository from "../../infrastructure/repositories/booking.repository";

/**
 * Releases every expired active hold. This is intentionally lazy: booking and
 * availability operations call it before reading seat state, so no background
 * worker is required for the MVP.
 */
export async function expireExpiredHolds(now = new Date()): Promise<number> {
  return repository.transaction(async (tx) => {
    const holds = await repository.findExpiredHoldsForUpdate(tx, now);
    let expiredCount = 0;

    for (const hold of holds) {
      const marked = await repository.markHoldStatus(tx, hold.id, "EXPIRED", "ACTIVE");

      if (marked.count === 0) {
        continue;
      }

      const released = await repository.releaseSeatsForHold(tx, hold.id);
      await repository.decrementScheduleSeats(tx, hold.scheduleId, released.count);
      expiredCount += 1;
    }

    return expiredCount;
  });
}

/**
 * Expires a single hold if its deadline has passed. The hold row is locked so a
 * concurrent booking cannot convert the same hold while it is being released.
 */
export async function expireHoldIfDue(holdId: string, now = new Date()): Promise<boolean> {
  return repository.transaction(async (tx) => {
    await repository.lockHold(tx, holdId);
    const hold = await repository.findHoldForUpdate(tx, holdId);

    if (!hold || hold.status !== "ACTIVE" || hold.expiresAt > now) {
      return false;
    }

    const marked = await repository.markHoldStatus(tx, holdId, "EXPIRED", "ACTIVE");

    if (marked.count === 0) {
      return false;
    }

    const released = await repository.releaseSeatsForHold(tx, holdId);
    await repository.decrementScheduleSeats(tx, hold.scheduleId, released.count);
    return true;
  });
}
