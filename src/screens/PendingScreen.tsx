import React from 'react';
import { PendingDesignNotice } from '../components/PendingDesignNotice';

interface PendingScreenProps {
  title: string;
  subtitle?: string;
  onBackHome: () => void;
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

export const PendingScreen: React.FC<PendingScreenProps> = ({
  title,
  subtitle,
  onBackHome,
  secondaryAction,
}) => {
  return (
    <section aria-label={title} className="py-3 sm:py-5 max-w-xl mx-auto">
      <h1 className="text-xl sm:text-2xl font-extrabold text-[#111315] mb-4">
        {title}
      </h1>

      <PendingDesignNotice
        subtitle={subtitle}
        onBackHome={onBackHome}
        secondaryAction={secondaryAction}
      />
    </section>
  );
};
