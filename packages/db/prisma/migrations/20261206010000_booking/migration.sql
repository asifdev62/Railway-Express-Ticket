-- CreateEnum
CREATE TYPE "SeatStatus" AS ENUM ('AVAILABLE', 'HELD', 'BOOKED');

-- CreateEnum
CREATE TYPE "HoldStatus" AS ENUM ('ACTIVE', 'CONVERTED', 'EXPIRED', 'RELEASED');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED');

-- CreateTable
CREATE TABLE "journey_seat" (
    "id" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "seatNumber" INTEGER NOT NULL,
    "coachCode" TEXT NOT NULL,
    "seatInCoach" INTEGER NOT NULL,
    "status" "SeatStatus" NOT NULL DEFAULT 'AVAILABLE',
    "holdId" TEXT,
    "bookingId" TEXT,
    "heldUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journey_seat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seat_hold" (
    "id" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "passengerId" TEXT NOT NULL,
    "status" "HoldStatus" NOT NULL DEFAULT 'ACTIVE',
    "seatCount" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "idempotencyKey" TEXT,
    "convertedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seat_hold_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "booking" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "passengerId" TEXT NOT NULL,
    "holdId" TEXT,
    "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
    "seatCount" INTEGER NOT NULL,
    "totalAmount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "passengerName" TEXT NOT NULL,
    "passengerEmail" TEXT NOT NULL,
    "passengerPhone" TEXT,
    "idempotencyKey" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "booking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "journey_seat_scheduleId_status_idx" ON "journey_seat"("scheduleId", "status");

-- CreateIndex
CREATE INDEX "journey_seat_holdId_idx" ON "journey_seat"("holdId");

-- CreateIndex
CREATE INDEX "journey_seat_bookingId_idx" ON "journey_seat"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "journey_seat_scheduleId_seatNumber_key" ON "journey_seat"("scheduleId", "seatNumber");

-- CreateIndex
CREATE INDEX "seat_hold_scheduleId_status_idx" ON "seat_hold"("scheduleId", "status");

-- CreateIndex
CREATE INDEX "seat_hold_expiresAt_idx" ON "seat_hold"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "seat_hold_passengerId_idempotencyKey_key" ON "seat_hold"("passengerId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "booking_passengerId_createdAt_idx" ON "booking"("passengerId", "createdAt");

-- CreateIndex
CREATE INDEX "booking_scheduleId_status_idx" ON "booking"("scheduleId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "booking_reference_key" ON "booking"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "booking_holdId_key" ON "booking"("holdId");

-- CreateIndex
CREATE UNIQUE INDEX "booking_passengerId_idempotencyKey_key" ON "booking"("passengerId", "idempotencyKey");

-- AddForeignKey
ALTER TABLE "journey_seat" ADD CONSTRAINT "journey_seat_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "schedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journey_seat" ADD CONSTRAINT "journey_seat_holdId_fkey" FOREIGN KEY ("holdId") REFERENCES "seat_hold"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journey_seat" ADD CONSTRAINT "journey_seat_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_hold" ADD CONSTRAINT "seat_hold_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "schedule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_hold" ADD CONSTRAINT "seat_hold_passengerId_fkey" FOREIGN KEY ("passengerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking" ADD CONSTRAINT "booking_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "schedule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking" ADD CONSTRAINT "booking_passengerId_fkey" FOREIGN KEY ("passengerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking" ADD CONSTRAINT "booking_holdId_fkey" FOREIGN KEY ("holdId") REFERENCES "seat_hold"("id") ON DELETE SET NULL ON UPDATE CASCADE;
