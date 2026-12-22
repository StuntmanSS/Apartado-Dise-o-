import React from 'react';

interface ShitbidLogoProps {
  variant?: 'onDark' | 'onLight';
  size?: 'header' | 'large';
}

export const ShitbidLogo: React.FC<ShitbidLogoProps> = ({
  variant = 'onDark',
  size = 'header',
}) => {
  const isLarge = size === 'large';
  const primaryTextColor = variant === 'onDark' ? 'text-white' : 'text-[#111315]';

  return (
    <div
      className={`inline-flex flex-col items-center select-none leading-none ${
        isLarge ? 'gap-0.5' : 'gap-0'
      }`}
    >
      <div className="relative inline-flex flex-col items-center -rotate-[2.5deg] origin-center">
        <span
          className={`font-logo font-black italic tracking-[-0.03em] block text-center ${
            isLarge ? 'text-[46px] sm:text-[54px]' : 'text-[27px] sm:text-[31px]'
          } leading-[0.86]`}
        >
          <span className={primaryTextColor}>SHIT</span>
          <span className="text-[#00B8C5]">BID</span>
        </span>

        {/* Línea azul turquesa característica centrada como separador dinámico */}
        <span
          aria-hidden="true"
          className={`block rounded-full bg-gradient-to-r from-[#00B8C5]/75 via-[#00D0DF] to-[#00B8C5] ${
            isLarge
              ? 'w-[92%] h-[4px] my-1.5'
              : 'w-[90%] h-[2.5px] my-[3px]'
          }`}
        />

        <span
          className={`font-logo font-extrabold italic uppercase text-center ${primaryTextColor} ${
            isLarge
              ? 'text-[17px] sm:text-[19px] tracking-[0.14em]'
              : 'text-[11px] sm:text-[12.5px] tracking-[0.12em]'
          } leading-none`}
        >
          AUTOSUBASTAS
        </span>
      </div>
    </div>
  );
};
