"use client";

import React, { createContext, useContext, useState, useCallback } from "react";

export interface ModalData {
  name: string;
  brand: string;
  price: number;
  desc: string;
  imageUrl?: string;
  productId?: string;
  slug?: string;
}

interface ModalContextType {
  modalData: ModalData | null;
  isOpen: boolean;
  openModal: (data: ModalData) => void;
  closeModal: () => void;
}

const ModalContext = createContext<ModalContextType | null>(null);

export function ModalProvider({ children }: { children: React.ReactNode }) {
  const [modalData, setModalData] = useState<ModalData | null>(null);

  const openModal = useCallback((data: ModalData) => {
    setModalData(data);
  }, []);

  const closeModal = useCallback(() => {
    setModalData(null);
  }, []);

  return (
    <ModalContext.Provider
      value={{
        modalData,
        isOpen: !!modalData,
        openModal,
        closeModal,
      }}
    >
      {children}
    </ModalContext.Provider>
  );
}

export function useModal() {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error("useModal must be used within ModalProvider");
  return ctx;
}
