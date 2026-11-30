import type {
  Appointment,
  AppointmentStatus,
  BillingInvoice,
  CreateAppointmentDto,
  CreateBillingDto,
  CreateMedicationAdministrationDto,
  CreatePatientDto,
  CreatePrescriptionDto,
  CreateVitalSignDto,
  Doctor,
  Medicine,
  Patient,
  Prescription,
  VitalSign,
} from '@/types';
import type { ReceptionistAiTask } from '@/types/ai';
import {
  localDb,
  resetDemoDatabase,
  type AuthLoginPayload,
  type AuthResponse,
  type BackendUser,
  type HospitalWorkspace,
  type RegisterPayload,
} from '@/services/local-db';

export type {
  AuthLoginPayload,
  AuthResponse,
  BackendUser,
  HospitalWorkspace,
  RegisterPayload,
};

export { resetDemoDatabase };

export interface LocalResponse<T> {
  data: T;
}

async function resolveLocal<T>(fn: () => T): Promise<LocalResponse<T>> {
  return { data: fn() };
}

// ─── Typed Local API Methods (100% In-Browser / localStorage) ────────────────

export const api = {
  hospitals: {
    list: (): Promise<LocalResponse<HospitalWorkspace[]>> =>
      resolveLocal(() => localDb.hospitals.list()),
    register: (data: {
      name: string;
      slug: string;
      address?: string;
      phone?: string;
      ownerName: string;
      email: string;
      password: string;
    }): Promise<LocalResponse<AuthResponse & { hospital: HospitalWorkspace }>> =>
      resolveLocal(() => localDb.hospitals.register(data)),
  },

  auth: {
    login: (data: AuthLoginPayload): Promise<LocalResponse<AuthResponse>> =>
      resolveLocal(() => localDb.auth.login(data)),
    register: (data: RegisterPayload): Promise<LocalResponse<AuthResponse>> =>
      resolveLocal(() => localDb.auth.register(data, false)),
    createStaff: (data: RegisterPayload): Promise<LocalResponse<AuthResponse>> =>
      resolveLocal(() => localDb.auth.register(data, true)),
    current: (): Promise<LocalResponse<BackendUser>> =>
      resolveLocal(() => localDb.auth.current()),
  },

  admin: {
    getUsers: (): Promise<LocalResponse<BackendUser[]>> =>
      resolveLocal(() => localDb.admin.getUsers()),
  },

  patients: {
    getAll: (): Promise<LocalResponse<Patient[]>> =>
      resolveLocal(() => localDb.patients.getAll()),
    getOne: (id: string): Promise<LocalResponse<Patient>> =>
      resolveLocal(() => localDb.patients.getOne(id)),
    create: (data: CreatePatientDto): Promise<LocalResponse<Patient>> =>
      resolveLocal(() => localDb.patients.create(data)),
    update: (
      id: string,
      data: Partial<Omit<Patient, 'id' | 'createdAt' | 'updatedAt'>>
    ): Promise<LocalResponse<Patient>> =>
      resolveLocal(() => localDb.patients.update(id, data)),
    delete: (id: string): Promise<LocalResponse<void>> =>
      resolveLocal(() => localDb.patients.delete(id)),
  },

  doctors: {
    getAll: (): Promise<LocalResponse<Doctor[]>> =>
      resolveLocal(() => localDb.doctors.getAll()),
    getBookable: (): Promise<LocalResponse<Doctor[]>> =>
      resolveLocal(() => localDb.doctors.getBookable()),
    getOne: (id: string): Promise<LocalResponse<Doctor>> =>
      resolveLocal(() => localDb.doctors.getOne(id)),
    create: (
      data: Omit<Doctor, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
    ): Promise<LocalResponse<Doctor>> =>
      resolveLocal(() => localDb.doctors.create(data)),
    update: (
      id: string,
      data: Partial<Omit<Doctor, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
    ): Promise<LocalResponse<Doctor>> =>
      resolveLocal(() => localDb.doctors.update(id, data)),
    delete: (id: string): Promise<LocalResponse<void>> =>
      resolveLocal(() => localDb.doctors.delete(id)),
  },

  appointments: {
    getAll: (): Promise<LocalResponse<Appointment[]>> =>
      resolveLocal(() => localDb.appointments.getAll()),
    getOne: (id: string): Promise<LocalResponse<Appointment>> =>
      resolveLocal(() => localDb.appointments.getOne(id)),
    create: (data: CreateAppointmentDto): Promise<LocalResponse<Appointment>> =>
      resolveLocal(() => localDb.appointments.create(data)),
    updateStatus: (
      id: string,
      status: AppointmentStatus
    ): Promise<LocalResponse<Appointment>> =>
      resolveLocal(() => localDb.appointments.updateStatus(id, status)),
  },

  prescriptions: {
    getAll: (): Promise<LocalResponse<Prescription[]>> =>
      resolveLocal(() => localDb.prescriptions.getAll()),
    getOne: (id: string): Promise<LocalResponse<Prescription>> =>
      resolveLocal(() => localDb.prescriptions.getOne(id)),
    create: (data: CreatePrescriptionDto): Promise<LocalResponse<Prescription>> =>
      resolveLocal(() => localDb.prescriptions.create(data)),
  },

  medicines: {
    getAll: (): Promise<LocalResponse<Medicine[]>> =>
      resolveLocal(() => localDb.medicines.getAll()),
  },

  nurses: {
    update: (
      id: string,
      data: { department?: string; shift?: string }
    ): Promise<LocalResponse<unknown>> =>
      resolveLocal(() => localDb.nurses.update(id, data)),
    delete: (id: string): Promise<LocalResponse<void>> =>
      resolveLocal(() => localDb.nurses.delete(id)),
    getVitals: (patientId?: string): Promise<LocalResponse<VitalSign[]>> =>
      resolveLocal(() => localDb.nurses.getVitals(patientId)),
    createVitalSign: (data: CreateVitalSignDto): Promise<LocalResponse<VitalSign>> =>
      resolveLocal(() => localDb.nurses.createVitalSign(data)),
    getMedicationOrders: (patientId?: string): Promise<LocalResponse<Prescription[]>> =>
      resolveLocal(() => localDb.nurses.getMedicationOrders(patientId)),
    recordMedicationAdministration: (
      data: CreateMedicationAdministrationDto
    ): Promise<LocalResponse<{ id: string; prescriptionItemId: string; administeredAt: string }>> =>
      resolveLocal(() => localDb.nurses.recordMedicationAdministration(data)),
  },

  billing: {
    getAll: (): Promise<LocalResponse<BillingInvoice[]>> =>
      resolveLocal(() => localDb.billing.getAll()),
    getOne: (id: string): Promise<LocalResponse<BillingInvoice>> =>
      resolveLocal(() => localDb.billing.getOne(id)),
    createInvoice: (data: CreateBillingDto): Promise<LocalResponse<BillingInvoice>> =>
      resolveLocal(() => localDb.billing.createInvoice(data)),
  },

  receptionists: {
    update: (id: string, data: { deskNumber?: string }): Promise<LocalResponse<unknown>> =>
      resolveLocal(() => localDb.receptionists.update(id, data)),
    delete: (id: string): Promise<LocalResponse<void>> =>
      resolveLocal(() => localDb.receptionists.delete(id)),
  },

  ai: {
    summarize: (
      patientId: string,
      prompt?: string
    ): Promise<LocalResponse<{ patientId: string; summary: string }>> =>
      resolveLocal(() => localDb.ai.summarize(patientId, prompt)),
    draftClinicalNote: (
      patientId: string,
      prompt?: string
    ): Promise<LocalResponse<{ patientId: string; draft: string }>> =>
      resolveLocal(() => localDb.ai.draftClinicalNote(patientId, prompt)),
    copilot: (
      patientId: string,
      prompt: string
    ): Promise<LocalResponse<{ patientId: string; response: string }>> =>
      resolveLocal(() => localDb.ai.copilot(patientId, prompt)),
    nurseCopilot: (
      patientId: string,
      prompt: string
    ): Promise<LocalResponse<{ patientId: string; response: string }>> =>
      resolveLocal(() => localDb.ai.nurseCopilot(patientId, prompt)),
    receptionistCopilot: (
      task: ReceptionistAiTask
    ): Promise<LocalResponse<{ task: ReceptionistAiTask; response: string }>> =>
      resolveLocal(() => localDb.ai.receptionistCopilot(task)),
  },
};

export default api;
