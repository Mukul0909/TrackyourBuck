import React, { createContext, useContext, useState, useEffect } from "react";

type CurrencyProviderProps = {
  children: React.ReactNode;
};

type CurrencyProviderState = {
  currency: string;
  setCurrency: (c: string) => void;
  formatAmount: (amount: number) => string;
};

const CurrencyContext = createContext<CurrencyProviderState>({
  currency: "INR",
  setCurrency: () => {},
  formatAmount: () => "",
});

export const CurrencyProvider = ({ children }: CurrencyProviderProps) => {
  const [currency, setCurrency] = useState(() => {
    return localStorage.getItem("spendly-currency") || "INR";
  });

  useEffect(() => {
    localStorage.setItem("spendly-currency", currency);
  }, [currency]);

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatAmount }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);
