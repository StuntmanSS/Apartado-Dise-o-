import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { PublishCategory } from '../../types';
import { SellerIntroStep } from '../../utils/sellerIntroStorage';
import { ShitbidLogo } from '../../components/ShitbidLogo';
import introBearMagnifierImg from '../../assets/images/intro_oso_lupa_camaro_1797951579909.jpg';
import introBearsHandshakeImg from '../../assets/images/intro_osos_apreton_manos_1797951580315.jpg';
import introBearFarewellImg from '../../assets/images/intro_oso_despedida_coche_1797951581786.jpg';
import introBearDrivingImg from '../../assets/images/intro_oso_conduciendo_feliz_1797951583095.jpg';

interface SellerIntroScreenProps {
  draftId: string;
  category: PublishCategory;
  currentStep: SellerIntroStep;
  onStepChange: (step: SellerIntroStep) => void;
  onBackToCategory: () => void;
  onComplete: () => void;
}

interface IntroSlide {
  step: SellerIntroStep;
  title: string;
  paragraphs: string[];
  imageUrl: string;
  imageAlt: string;
}

const INTRO_SLIDES: IntroSlide[] = [
  {
    step: 1,
    title: 'Queremos ser los ojos del comprador',
    paragraphs: [
      'En SHITBID sabemos que preparar una ficha tan detallada lleva tiempo. Y sí, somos conscientes de que vamos a pedirte bastantes datos y fotografías.',
      'Pero tenemos un motivo: queremos que quien puje por tu coche pueda hacerse una idea lo más fiel posible de lo que está comprando, incluso antes de verlo en persona.',
      'No queremos ser una plataforma más de anuncios. Queremos que la confianza sea nuestra mayor ventaja.',
    ],
    imageUrl: introBearMagnifierImg,
    imageAlt:
      'El osito de SHITBID examinando un Chevrolet Camaro de cuarta generación con una lupa',
  },
  {
    step: 2,
    title: 'Cuanto más sepa el comprador, mejor para todos',
    paragraphs: [
      'No esperamos que conozcas de memoria cada detalle de tu vehículo ni que tengas todas las respuestas.',
      'Hay campos que podrás dejar sin completar cuando no dispongas de esa información. No pasa nada: es mejor reconocer que algo se desconoce que intentar adivinarlo.',
      'Eso sí, cuanto más completa y detallada sea la ficha, más fácil será que el comprador tome una decisión con confianza y menos posibilidades habrá de malentendidos, desistimientos o conflictos después de la adjudicación.',
    ],
    imageUrl: introBearsHandshakeImg,
    imageAlt:
      'Dos ositos de SHITBID dándose la mano frente a un Camaro simbolizando confianza entre comprador y vendedor',
  },
  {
    step: 3,
    title: 'Cuéntalo como te gustaría que te lo contasen',
    paragraphs: [
      'Un arañazo, un rezume de aceite, una ITV caducada o un defecto que no se aprecia en las fotografías pueden parecer detalles pequeños.',
      'Pero para quien está pensando en invertir su dinero pueden ser importantes.',
      'Te pedimos que no ocultes desperfectos ni maquilles el estado del vehículo. Enseña también lo que no está perfecto. Las fotografías y las explicaciones sinceras no tienen por qué perjudicar una venta: ayudan a encontrar al comprador adecuado y a evitar sorpresas.',
    ],
    imageUrl: introBearFarewellImg,
    imageAlt:
      'El osito de SHITBID despidiéndose con cariño junto a su Chevrolet Camaro',
  },
  {
    step: 4,
    title: 'La confianza empieza por quien vende',
    paragraphs: [
      'Al publicar, eres responsable de que los datos, fotografías, vídeos y documentos que aportas sean auténticos, correspondan al vehículo y reflejen fielmente la información que conoces sobre él.',
      'Si desconoces algo, indícalo. Si hay un defecto, decláralo. Y si cometes un error, corrígelo.',
      'En SHITBID queremos vendedores que jueguen limpio y compradores que sepan dónde se meten. Esa es la comunidad que queremos construir.',
      'Gracias por ayudarnos a hacer las cosas de otra manera.',
    ],
    imageUrl: introBearDrivingImg,
    imageAlt:
      'El osito de SHITBID conduciendo feliz su Chevrolet Camaro por carretera abierta',
  },
];

export const SellerIntroScreen: React.FC<SellerIntroScreenProps> = ({
  draftId,
  category,
  currentStep,
  onStepChange,
  onBackToCategory,
  onComplete,
}) => {
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const isSubmittingRef = useRef(false);

  // Reiniciar el bloqueo anti-doble-clic si cambia la ficha o el paso
  useEffect(() => {
    isSubmittingRef.current = false;
  }, [draftId, currentStep]);

  const activeSlide =
    INTRO_SLIDES.find((slide) => slide.step === currentStep) ?? INTRO_SLIDES[0];
  const isFirstStep = currentStep === 1;
  const isLastStep = currentStep === 4;

  const categoryLabel =
    category === 'used'
      ? 'Usado / Seminuevo'
      : category === 'classic'
      ? 'Clásico'
      : 'Proyecto';

  const handleBack = () => {
    if (isSubmittingRef.current) return;
    if (isFirstStep) {
      onBackToCategory();
      return;
    }
    const prevStep = (currentStep - 1) as SellerIntroStep;
    onStepChange(prevStep);
  };

  const handleNextOrFinish = () => {
    if (isSubmittingRef.current) return;
    if (!isLastStep) {
      const nextStep = (currentStep + 1) as SellerIntroStep;
      onStepChange(nextStep);
      return;
    }
    isSubmittingRef.current = true;
    onComplete();
  };

  return (
    <section
      aria-label="Introducción para vendedores de SHITBID"
      className="py-3 sm:py-6 max-w-2xl mx-auto flex flex-col gap-3.5 sm:gap-4"
    >
      {/* 1. Cabecera con identidad SHITBID + 2. Texto pequeño "ANTES DE EMPEZAR" */}
      <header className="flex flex-col items-center text-center gap-2 pt-0.5">
        <ShitbidLogo variant="onLight" size="header" />

        <div className="flex items-center gap-2 text-[11px] sm:text-xs font-extrabold tracking-[0.14em] text-[#111315]">
          <span>ANTES DE EMPEZAR</span>
          <span aria-hidden="true" className="text-[#009AA6]">
            ·
          </span>
          <span className="font-bold tracking-normal text-[#525A62]">
            {categoryLabel}
          </span>
        </div>
      </header>

      {/* 3. Indicador de progreso (1 de 4 · 2 de 4 · 3 de 4 · 4 de 4) */}
      <div className="w-full max-w-xl mx-auto px-1">
        <div className="flex items-center justify-between text-xs font-extrabold text-[#111315] mb-2 tabular-nums">
          <span className="text-[#008C99]">Paso {currentStep} de 4</span>
          <span className="text-[#525A62]">{currentStep} de 4</span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={currentStep}
          aria-valuemin={1}
          aria-valuemax={4}
          aria-label={`Mensaje ${currentStep} de 4`}
          className="grid grid-cols-4 gap-2"
        >
          {INTRO_SLIDES.map((slide) => {
            const isCompleted = slide.step < currentStep;
            const isCurrent = slide.step === currentStep;
            return (
              <div
                key={slide.step}
                className={`h-2 rounded-full transition-colors duration-200 ${
                  isCurrent
                    ? 'bg-[#00B5C2]'
                    : isCompleted
                    ? 'bg-[#111315]'
                    : 'bg-[#D7E0E6]'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* 4. Recuadro turquesa claro protagonista con estructura fija para evitar saltos */}
      <article
        key={activeSlide.step}
        className="w-full rounded-[26px] sm:rounded-[30px] bg-gradient-to-b from-[#29C2CE] via-[#12B0BD] to-[#009CA8] p-4 sm:p-6 shadow-[0_12px_32px_rgba(0,156,168,0.24)] flex flex-col justify-between min-h-[500px] sm:min-h-[540px] transition-opacity duration-200"
      >
        <div className="flex flex-col items-center">
          {/* 5. Ilustración del osito correspondiente en la zona superior */}
          <div className="w-full max-w-[360px] sm:max-w-[410px] aspect-[4/3] rounded-[20px] sm:rounded-[22px] bg-white overflow-hidden shadow-[0_6px_20px_rgba(11,12,14,0.12)] flex items-center justify-center p-1.5">
            {!failedImages[activeSlide.step] ? (
              <img
                src={activeSlide.imageUrl}
                alt={activeSlide.imageAlt}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({
                    ...prev,
                    [activeSlide.step]: true,
                  }))
                }
                className="w-full h-full object-contain select-none"
              />
            ) : (
              <div className="w-full h-full rounded-[16px] bg-[#E8F8F9] flex flex-col items-center justify-center gap-2 p-4 text-center text-[#007B85]">
                <Sparkles className="w-8 h-8" strokeWidth={2.2} />
                <span className="text-xs font-extrabold">
                  Ilustración del osito de SHITBID ({activeSlide.step} de 4)
                </span>
              </div>
            )}
          </div>

          {/* 6. Título del mensaje en tipografía SHITBID blanca gruesa y expresiva */}
          <h1 className="mt-4 sm:mt-5 text-center font-logo italic font-black text-[23px] sm:text-[29px] leading-[1.12] tracking-[-0.01em] text-white text-balance drop-shadow-[0_1px_1px_rgba(0,0,0,0.14)] max-w-lg">
            {activeSlide.title}
          </h1>

          {/* 7. Texto explicativo en blanco con lectura cómoda */}
          <div className="mt-3.5 sm:mt-4 w-full max-w-xl space-y-2.5 sm:space-y-3 text-left sm:text-center text-[14.5px] sm:text-[15.5px] font-semibold leading-[1.58] text-white/95">
            {activeSlide.paragraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        </div>
      </article>

      {/* 8. Zona inferior con navegación (9. VOLVER · 10. SIGUIENTE / EMPEZAR A PREPARAR MI SUBASTA) */}
      <nav
        aria-label="Navegación de la introducción"
        className="w-full pt-0.5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3"
      >
        <button
          type="button"
          onClick={handleBack}
          className="h-12 sm:h-[52px] sm:min-w-[140px] px-5 rounded-2xl bg-white hover:bg-[#EDF1F4] active:scale-[0.985] text-[#111315] border border-black/10 font-extrabold text-sm tracking-wide inline-flex items-center justify-center gap-2 shadow-[0_2px_8px_rgba(15,23,42,0.06)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={2.6} />
          <span>VOLVER</span>
        </button>

        <button
          type="button"
          onClick={handleNextOrFinish}
          className={`flex-1 h-12 sm:h-[52px] px-5 rounded-2xl font-extrabold text-sm sm:text-[15px] tracking-wide inline-flex items-center justify-center gap-2 transition-all active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5C2] ${
            isLastStep
              ? 'bg-[#111315] hover:bg-[#23272B] text-white shadow-[0_8px_20px_rgba(17,19,21,0.25)]'
              : 'bg-[#00B5C2] hover:bg-[#00A3AF] text-white shadow-[0_6px_18px_rgba(0,181,194,0.32)]'
          }`}
        >
          {isLastStep ? (
            <>
              <Check className="w-4 h-4 text-[#00D0DF] shrink-0" strokeWidth={3} />
              <span className="truncate">EMPEZAR A PREPARAR MI SUBASTA</span>
            </>
          ) : (
            <>
              <span>SIGUIENTE</span>
              <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2.6} />
            </>
          )}
        </button>
      </nav>
    </section>
  );
};
