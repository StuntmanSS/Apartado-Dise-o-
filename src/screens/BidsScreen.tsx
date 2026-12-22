import React from 'react';
import { PendingDesignNotice } from '../components/PendingDesignNotice';

interface BidsScreenProps {
  onBackHome: () => void;
}

export const BidsScreen: React.FC<BidsScreenProps> = ({ onBackHome }) => {
  return (
    <section aria-label="Mis pujas" className="py-3 sm:py-5 max-w-xl mx-auto">
      <h1 className="text-xl sm:text-2xl font-extrabold text-[#111315] mb-4">
        Mis pujas
      </h1>

      <PendingDesignNotice
        subtitle="Aquí podrás consultar tus pujas activas y el historial cuando definamos esta pantalla."
        onBackHome={onBackHome}
      />
    </section>
  );
};
