"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export const MAX_SEATS_PER_BOOKING = 6;

export interface SelectedSeat {
  id: string;
  label: string;
  categoryCode: string;
  categoryName: string;
  fare: number;
}

interface SeatSelectionContextValue {
  selectedSeats: SelectedSeat[];
  totalPrice: number;
  maxSeats: number;
  canSelectMore: boolean;
  isSeatSelectable: (seatId: string) => boolean;
  toggleSeat: (seat: SelectedSeat) => void;
  removeSeat: (seatId: string) => void;
  clearSeats: () => void;
}

const SeatSelectionContext = createContext<SeatSelectionContextValue | null>(null);

export function SeatSelectionProvider({
  children,
  disabled = false,
}: {
  children: ReactNode;
  disabled?: boolean;
}) {
  const [selectedSeats, setSelectedSeats] = useState<SelectedSeat[]>([]);

  const toggleSeat = useCallback(
    (seat: SelectedSeat) => {
      setSelectedSeats((current) => {
        if (current.some((selected) => selected.id === seat.id)) {
          return current.filter((selected) => selected.id !== seat.id);
        }

        if (disabled || current.length >= MAX_SEATS_PER_BOOKING) {
          return current;
        }

        return [...current, seat];
      });
    },
    [disabled],
  );

  const removeSeat = useCallback((seatId: string) => {
    setSelectedSeats((current) => current.filter((seat) => seat.id !== seatId));
  }, []);

  const clearSeats = useCallback(() => {
    setSelectedSeats([]);
  }, []);

  const value = useMemo<SeatSelectionContextValue>(
    () => ({
      selectedSeats,
      totalPrice: selectedSeats.reduce((sum, seat) => sum + seat.fare, 0),
      maxSeats: MAX_SEATS_PER_BOOKING,
      canSelectMore: selectedSeats.length < MAX_SEATS_PER_BOOKING,
      isSeatSelectable: (seatId: string) =>
        !disabled &&
        (selectedSeats.some((seat) => seat.id === seatId) ||
          selectedSeats.length < MAX_SEATS_PER_BOOKING),
      toggleSeat,
      removeSeat,
      clearSeats,
    }),
    [clearSeats, disabled, removeSeat, selectedSeats, toggleSeat],
  );

  return <SeatSelectionContext.Provider value={value}>{children}</SeatSelectionContext.Provider>;
}

export function useSeatSelection() {
  const context = useContext(SeatSelectionContext);

  if (!context) {
    throw new Error("useSeatSelection must be used inside a SeatSelectionProvider.");
  }

  return context;
}
