import { PublishDraft } from '../types';

const STORAGE_SELLER_INTRO_KEY = 'shitbid_proto_seller_intro_v1';

export type SellerIntroStep = 1 | 2 | 3 | 4;

export interface SellerIntroRecord {
  completed: boolean;
  currentStep: SellerIntroStep;
  updatedAt: string;
  completedAt?: string;
}

type SellerIntroMap = Record<string, SellerIntroRecord>;

function clampStep(step: number | undefined): SellerIntroStep {
  if (step === 2 || step === 3 || step === 4) return step;
  return 1;
}

function readAllRecords(): SellerIntroMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_SELLER_INTRO_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as SellerIntroMap;
    }
    return {};
  } catch {
    return {};
  }
}

function writeAllRecords(records: SellerIntroMap): void {
  try {
    window.localStorage.setItem(
      STORAGE_SELLER_INTRO_KEY,
      JSON.stringify(records)
    );
  } catch {
    // Ignorar errores de cuota de almacenamiento local
  }
}

export function getSellerIntroRecord(draftId: string): SellerIntroRecord | null {
  if (!draftId) return null;
  const records = readAllRecords();
  return records[draftId] ?? null;
}

export function saveSellerIntroStep(
  draftId: string,
  step: SellerIntroStep
): void {
  if (!draftId) return;
  const records = readAllRecords();
  const existing = records[draftId];
  records[draftId] = {
    completed: existing?.completed ?? false,
    currentStep: clampStep(step),
    updatedAt: new Date().toISOString(),
    completedAt: existing?.completedAt,
  };
  writeAllRecords(records);
}

export function markSellerIntroCompleted(draftId: string): void {
  if (!draftId) return;
  const now = new Date().toISOString();
  const records = readAllRecords();
  records[draftId] = {
    completed: true,
    currentStep: 4,
    updatedAt: now,
    completedAt: now,
  };
  writeAllRecords(records);
}

export function clearSellerIntroRecord(draftId: string): void {
  if (!draftId) return;
  const records = readAllRecords();
  if (draftId in records) {
    delete records[draftId];
    writeAllRecords(records);
  }
}

export function getResumeSellerIntroStep(draft: PublishDraft): SellerIntroStep {
  const record = getSellerIntroRecord(draft.id);
  if (record) {
    return clampStep(record.currentStep);
  }
  return clampStep(draft.sellerIntroStep);
}

export function shouldShowSellerIntro(
  draft: PublishDraft | null,
  options: {
    isEditingExistingSubmission: boolean;
    hasSubstantialData: boolean;
  }
): boolean {
  if (!draft) return false;
  if (options.isEditingExistingSubmission || draft.correctionFromAdmin) {
    return false;
  }

  const record = getSellerIntroRecord(draft.id);
  if (record?.completed || draft.sellerIntroCompleted === true) {
    return false;
  }

  if (record && !record.completed) {
    return true;
  }

  if (draft.sellerIntroCompleted === false) {
    return true;
  }

  // Respaldo para borradores antiguos ya rellenados antes de añadir esta introducción
  if (options.hasSubstantialData) {
    return false;
  }

  return true;
}
