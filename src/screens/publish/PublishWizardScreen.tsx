import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Save,
} from 'lucide-react';
import { DemoUser, PublishDraft } from '../../types';
import { evaluatePublishDraft } from '../../utils/publishScoring';
import {
  resolveDraftOrientativePrice,
  validateAuctionPricing,
} from '../../utils/auctionPricing';
import {
  AdaptiveProgressBar,
  getStepsForCategory,
} from '../../components/publish/AdaptiveProgressBar';
import { Step1VehicleData } from './Step1VehicleData';
import { Step2ExteriorWheels } from './Step2ExteriorWheels';
import { Step3Interior } from './Step3Interior';
import { Step4EngineMechanics } from './Step4EngineMechanics';
import { Step5VideoDescription } from './Step5VideoDescription';
import { ProjectStep2PhotosVideo } from './ProjectStep2PhotosVideo';
import { ProjectStep3State } from './ProjectStep3State';
import { FinalReviewStep } from './FinalReviewStep';

interface PublishWizardScreenProps {
  draft: PublishDraft;
  user: DemoUser;
  onUpdateDraft: (patch: Partial<PublishDraft>) => void;
  onSaveDraftManually: () => void;
  onBackToCategory: () => void;
  onSubmitDraft: () => void;
}

export const PublishWizardScreen: React.FC<PublishWizardScreenProps> = ({
  draft,
  user,
  onUpdateDraft,
  onSaveDraftManually,
  onBackToCategory,
  onSubmitDraft,
}) => {
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [reserveBlockWarning, setReserveBlockWarning] = useState(false);

  const category = draft.category ?? 'used';
  const steps = getStepsForCategory(category);
  const totalSteps = steps.length;
  const currentStep = Math.min(Math.max(1, draft.currentStep), totalSteps);
  const scoring = evaluatePublishDraft(draft);
  const orientativePrice = resolveDraftOrientativePrice(draft);
  const pricingValidation = validateAuctionPricing({
    orientativePrice,
    reserveChoice: draft.reserveChoice,
    hasReservePrice: draft.hasReservePrice,
    reservePrice: draft.reservePrice,
    reserveAboveOrientativeConfirmed: draft.reserveAboveOrientativeConfirmed,
    noReserveAccepted: draft.noReserveAccepted,
  });
  const reserveComplete = pricingValidation.valid;
  const isOnStep5Pricing = category !== 'project' && currentStep === 5;
  const showReserveBlock = isOnStep5Pricing && reserveBlockWarning && !reserveComplete;

  const vehicleHeadline =
    [draft.make, draft.model, draft.engineName, draft.manufactureYear]
      .filter(Boolean)
      .join(' · ') || 'Nueva ficha sin identificar todavía';

  const goToStep = (stepNumber: number) => {
    const safe = Math.min(Math.max(1, stepNumber), totalSteps);
    // Bloquear avance desde Paso 5 a Revisión final si falta decidir el precio de reserva
    if (category !== 'project' && currentStep === 5 && safe > 5 && !reserveComplete) {
      setReserveBlockWarning(true);
      const el = document.getElementById('pricing-reserve-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    setReserveBlockWarning(false);
    onUpdateDraft({ currentStep: safe });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = () => {
    onSaveDraftManually();
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2400);
  };

  const isLastStep = currentStep === totalSteps;
  const nextStepDef = steps.find((s) => s.number === currentStep + 1);

  return (
    <section
      aria-label="Ficha de publicación de vehículo"
      className="py-3 sm:py-5 max-w-4xl mx-auto space-y-3.5"
    >
      {/* Cabecera de acción rápida: volver a categoría + guardar borrador */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToCategory}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] text-[#111315] font-bold text-xs hover:bg-[#EDF1F4] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2.5} />
          Cambiar categoría
        </button>

        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#111315] hover:bg-[#23272B] text-white font-bold text-xs transition-colors cursor-pointer"
        >
          {savedFeedback ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-[#00C2D1]" />
              Borrador guardado
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5 text-[#00C2D1]" />
              Guardar borrador
            </>
          )}
        </button>
      </div>

      {/* Aviso si viene de una corrección solicitada por administración */}
      {draft.correctionFromAdmin && (
        <div className="rounded-2xl bg-[#FEF3C7] border border-[#F59E0B]/60 p-3.5 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
          <div className="text-xs text-[#78350F] leading-relaxed">
            <p className="font-extrabold">
              Correcciones solicitadas por el equipo de revisión de SHITBID:
            </p>
            <p className="mt-0.5">{draft.correctionFromAdmin}</p>
            <p className="mt-1 text-[11px] font-semibold">
              Tras realizar los cambios, vuelve al paso final para aceptar de nuevo la declaración de veracidad y reenviar a revisión.
            </p>
          </div>
        </div>
      )}

      {/* Barra de progreso adaptativa (6 pasos Usado/Clásico · 4 pasos Proyecto) */}
      <AdaptiveProgressBar
        category={category}
        currentStep={currentStep}
        stepMissingCounts={scoring.stepMissingCounts}
        progressPercent={scoring.progressPercent}
        completenessPercent={scoring.completenessPercent}
        onSelectStep={goToStep}
      />

      {/* Resumen compacto del vehículo en curso (estilo referencia imagen 2) */}
      {currentStep > 1 && (
        <div className="bg-white rounded-2xl px-4 py-2.5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] border border-black/[0.05] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[10px] font-bold text-[#606A73] uppercase">
              Vehículo en publicación
            </span>
            <p className="text-xs sm:text-sm font-extrabold text-[#111315] truncate">
              {vehicleHeadline}
            </p>
          </div>
          <button
            type="button"
            onClick={() => goToStep(1)}
            className="text-xs font-extrabold text-[#009AA6] hover:underline shrink-0 cursor-pointer"
          >
            Editar datos
          </button>
        </div>
      )}

      {/* Contenido del paso activo */}
      <div>
        {category === 'project' ? (
          <>
            {currentStep === 1 && (
              <Step1VehicleData
                draft={draft}
                missingFields={scoring.missingFields}
                onUpdate={onUpdateDraft}
              />
            )}
            {currentStep === 2 && (
              <ProjectStep2PhotosVideo draft={draft} onUpdate={onUpdateDraft} />
            )}
            {currentStep === 3 && (
              <ProjectStep3State draft={draft} onUpdate={onUpdateDraft} />
            )}
            {currentStep === 4 && (
              <FinalReviewStep
                draft={draft}
                user={user}
                scoring={scoring}
                onUpdate={onUpdateDraft}
                onJumpToStep={goToStep}
                onSubmit={onSubmitDraft}
              />
            )}
          </>
        ) : (
          <>
            {currentStep === 1 && (
              <Step1VehicleData
                draft={draft}
                missingFields={scoring.missingFields}
                onUpdate={onUpdateDraft}
              />
            )}
            {currentStep === 2 && (
              <Step2ExteriorWheels draft={draft} onUpdate={onUpdateDraft} />
            )}
            {currentStep === 3 && (
              <Step3Interior draft={draft} onUpdate={onUpdateDraft} />
            )}
            {currentStep === 4 && (
              <Step4EngineMechanics
                draft={draft}
                onUpdate={onUpdateDraft}
                onJumpToStep1={() => goToStep(1)}
              />
            )}
            {currentStep === 5 && (
              <Step5VideoDescription
                draft={draft}
                onUpdate={onUpdateDraft}
                highlightReserveRequired={showReserveBlock}
              />
            )}
            {currentStep === 6 && (
              <FinalReviewStep
                draft={draft}
                user={user}
                scoring={scoring}
                onUpdate={onUpdateDraft}
                onJumpToStep={goToStep}
                onSubmit={onSubmitDraft}
              />
            )}
          </>
        )}
      </div>

      {/* Aviso bloqueante si falta configurar correctamente la reserva o confirmar reserva superior al orientativo */}
      {showReserveBlock && (
        <div className="rounded-2xl bg-[#FFF3E8] border-2 border-[#FF6B00] px-4 py-3 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
          <p className="text-xs font-extrabold text-[#9A3412] leading-snug">
            {pricingValidation.errors[0]?.message ??
              'Completa correctamente la configuración de reserva privada antes de continuar a la revisión final.'}
          </p>
        </div>
      )}

      {/* Navegación inferior entre pasos */}
      {!isLastStep && (
        <div className="pt-2 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() =>
              currentStep === 1 ? onBackToCategory() : goToStep(currentStep - 1)
            }
            className="h-12 px-4 sm:px-5 rounded-xl bg-white border border-black/10 hover:bg-[#EDF1F4] text-[#111315] font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Anterior
          </button>

          <button
            type="button"
            onClick={() => goToStep(currentStep + 1)}
            className={`flex-1 sm:flex-none sm:min-w-[260px] h-12 px-5 rounded-xl font-extrabold text-xs sm:text-sm tracking-wide inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
              isOnStep5Pricing && !reserveComplete
                ? 'bg-[#00B5C2]/55 hover:bg-[#00B5C2]/70 text-white shadow-none'
                : 'bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.99] text-white shadow-[0_4px_14px_rgba(0,181,194,0.3)]'
            }`}
          >
            <span>
              GUARDAR Y CONTINUAR A {nextStepDef?.shortLabel.toUpperCase()}
            </span>
            <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>
      )}

      {isLastStep && (
        <div className="pt-1 flex justify-start">
          <button
            type="button"
            onClick={() => goToStep(currentStep - 1)}
            className="h-10 px-4 rounded-xl bg-white border border-black/10 hover:bg-[#EDF1F4] text-[#111315] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver al paso anterior
          </button>
        </div>
      )}

      {/* Nota técnica de optimización futura */}
      <div className="rounded-xl bg-white/70 border border-black/[0.05] px-3.5 py-2.5 text-[11px] text-[#606A73] flex items-start gap-2">
        <ClipboardCheck className="w-4 h-4 text-[#009AA6] shrink-0 mt-0.5" />
        <span>
          Prototipo local: el borrador se conserva automáticamente en tu navegador al avanzar y retroceder entre pasos sin conectar ningún servicio externo.
        </span>
      </div>
    </section>
  );
};
