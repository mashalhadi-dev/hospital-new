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
  User,
  VitalSign,
} from '@/types';
import type { ReceptionistAiTask } from '@/types/ai';

// ─── Shared Auth / Workspace Types ───────────────────────────────────────────

export interface AuthLoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  hospitalId: string;
  role?: 'ADMIN' | 'DOCTOR' | 'NURSE' | 'RECEPTIONIST' | 'PATIENT';
  phone?: string;
  registrationSecret?: string;
  specialization?: string;
  department?: string;
  shift?: string;
  age?: number;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  deskNumber?: string;
  address?: string;
  medicalHistory?: string;
}

export interface BackendUser {
  id: string;
  email: string;
  name: string;
  role: User['role'];
  phone: string | null;
  createdAt: string;
  hospitalId: string;
  hospital: { name: string; slug: string };
  doctorProfile: { id: string } | null;
  nurseProfile: { id: string } | null;
  receptionistProfile: { id: string } | null;
  patientProfile: { id: string } | null;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: BackendUser;
}

export interface HospitalWorkspace {
  id: string;
  name: string;
  slug: string;
  address?: string;
  phone?: string;
}

// ─── Internal Stored Records ─────────────────────────────────────────────────

interface StoredUser extends BackendUser {
  password: string;
}

interface StoredDoctor extends Doctor {
  hospitalId: string;
}

interface StoredNurse {
  id: string;
  userId: string;
  hospitalId: string;
  department: string;
  shift?: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredReceptionist {
  id: string;
  userId: string;
  hospitalId: string;
  deskNumber?: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredPatient extends Patient {
  hospitalId: string;
}

interface StoredAppointment extends Appointment {
  hospitalId: string;
}

interface StoredPrescription extends Prescription {
  hospitalId: string;
}

interface StoredBillingInvoice extends BillingInvoice {
  hospitalId: string;
}

interface StoredVitalSign extends VitalSign {
  hospitalId: string;
}

interface LocalDatabase {
  version: number;
  hospitals: HospitalWorkspace[];
  users: StoredUser[];
  doctors: StoredDoctor[];
  nurses: StoredNurse[];
  receptionists: StoredReceptionist[];
  patients: StoredPatient[];
  medicines: Medicine[];
  appointments: StoredAppointment[];
  prescriptions: StoredPrescription[];
  vitals: StoredVitalSign[];
  billing: StoredBillingInvoice[];
}

const DB_STORAGE_KEY = 'docnode_local_db_v1';
const DB_VERSION = 1;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function createHttpError(status: number, message: string): Error & {
  response: { status: number; data: { message: string } };
} {
  const err = new Error(message) as Error & {
    response: { status: number; data: { message: string } };
  };
  err.response = { status, data: { message } };
  return err;
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function toPublicUser(u: StoredUser): BackendUser {
  const { password: _password, ...rest } = u;
  void _password;
  return rest;
}

function makeToken(userId: string): string {
  return `local-jwt.${userId}.${Date.now().toString(36)}`;
}

function parseTokenUserId(token: string | null): string | null {
  if (!token) return null;
  if (token.startsWith('local-jwt.')) {
    const parts = token.split('.');
    return parts[1] || null;
  }
  return null;
}

function getCurrentSessionUser(db: LocalDatabase): StoredUser | null {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem('accessToken');
  const tokenUserId = parseTokenUserId(token);
  if (tokenUserId) {
    const found = db.users.find((u) => u.id === tokenUserId);
    if (found) return found;
  }
  const rawUser = localStorage.getItem('docnode_user');
  if (rawUser) {
    try {
      const parsed = JSON.parse(rawUser) as { id?: string; email?: string };
      const found = db.users.find(
        (u) => (parsed.id && u.id === parsed.id) || (parsed.email && u.email === parsed.email)
      );
      if (found) return found;
    } catch {
      return null;
    }
  }
  return null;
}

// ─── Seed Data ───────────────────────────────────────────────────────────────

function createSeedDatabase(): LocalDatabase {
  const now = new Date();
  const isoNow = now.toISOString();
  const todayAt = (hours: number, minutes: number) => {
    const d = new Date(now);
    d.setHours(hours, minutes, 0, 0);
    return d.toISOString();
  };
  const daysAgo = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    return d.toISOString();
  };

  const hospital: HospitalWorkspace = {
    id: 'hosp-docnode-main',
    name: 'DocNode General Hospital',
    slug: 'docnode-general',
    address: '450 Medical Center Blvd, Suite 200',
    phone: '+1 (555) 234-5678',
  };

  const hospitalRef = { name: hospital.name, slug: hospital.slug };

  const users: StoredUser[] = [
    {
      id: 'user-admin-1',
      email: 'admin@docnode.med',
      password: 'Password123!',
      name: 'Olivia Mercer',
      role: 'ADMIN',
      phone: '+1 (555) 234-0001',
      createdAt: daysAgo(90),
      hospitalId: hospital.id,
      hospital: hospitalRef,
      doctorProfile: null,
      nurseProfile: null,
      receptionistProfile: null,
      patientProfile: null,
    },
    {
      id: 'user-doc-1',
      email: 'doctor@docnode.med',
      password: 'Password123!',
      name: 'Dr. Sarah Jenkins',
      role: 'DOCTOR',
      phone: '+1 (555) 234-0002',
      createdAt: daysAgo(85),
      hospitalId: hospital.id,
      hospital: hospitalRef,
      doctorProfile: { id: 'doc-1' },
      nurseProfile: null,
      receptionistProfile: null,
      patientProfile: null,
    },
    {
      id: 'user-doc-2',
      email: 'doctor2@docnode.med',
      password: 'Password123!',
      name: 'Dr. Aris Thorne',
      role: 'DOCTOR',
      phone: '+1 (555) 234-0003',
      createdAt: daysAgo(70),
      hospitalId: hospital.id,
      hospital: hospitalRef,
      doctorProfile: { id: 'doc-2' },
      nurseProfile: null,
      receptionistProfile: null,
      patientProfile: null,
    },
    {
      id: 'user-nurse-1',
      email: 'nurse@docnode.med',
      password: 'Password123!',
      name: 'Elena Rostova',
      role: 'NURSE',
      phone: '+1 (555) 234-0004',
      createdAt: daysAgo(65),
      hospitalId: hospital.id,
      hospital: hospitalRef,
      doctorProfile: null,
      nurseProfile: { id: 'nurse-1' },
      receptionistProfile: null,
      patientProfile: null,
    },
    {
      id: 'user-rec-1',
      email: 'receptionist@docnode.med',
      password: 'Password123!',
      name: 'Marcus Vance',
      role: 'RECEPTIONIST',
      phone: '+1 (555) 234-0005',
      createdAt: daysAgo(60),
      hospitalId: hospital.id,
      hospital: hospitalRef,
      doctorProfile: null,
      nurseProfile: null,
      receptionistProfile: { id: 'rec-1' },
      patientProfile: null,
    },
    {
      id: 'user-pat-1',
      email: 'patient@docnode.med',
      password: 'Password123!',
      name: 'Samira Khan',
      role: 'PATIENT',
      phone: '+1 (555) 812-3344',
      createdAt: daysAgo(45),
      hospitalId: hospital.id,
      hospital: hospitalRef,
      doctorProfile: null,
      nurseProfile: null,
      receptionistProfile: null,
      patientProfile: { id: 'pat-1' },
    },
  ];

  const doctors: StoredDoctor[] = [
    {
      id: 'doc-1',
      userId: 'user-doc-1',
      hospitalId: hospital.id,
      specialization: 'Interventional Cardiology',
      department: 'Cardiology',
      availability: 'Mon–Fri · 08:30–17:00',
      createdAt: daysAgo(85),
      updatedAt: isoNow,
      user: { id: 'user-doc-1', name: 'Dr. Sarah Jenkins' },
    },
    {
      id: 'doc-2',
      userId: 'user-doc-2',
      hospitalId: hospital.id,
      specialization: 'Internal Medicine',
      department: 'General Medicine',
      availability: 'Mon–Sat · 09:00–18:00',
      createdAt: daysAgo(70),
      updatedAt: isoNow,
      user: { id: 'user-doc-2', name: 'Dr. Aris Thorne' },
    },
  ];

  const nurses: StoredNurse[] = [
    {
      id: 'nurse-1',
      userId: 'user-nurse-1',
      hospitalId: hospital.id,
      department: 'Emergency & ICU',
      shift: 'Day Shift (07:00–19:00)',
      createdAt: daysAgo(65),
      updatedAt: isoNow,
    },
  ];

  const receptionists: StoredReceptionist[] = [
    {
      id: 'rec-1',
      userId: 'user-rec-1',
      hospitalId: hospital.id,
      deskNumber: 'Front Desk 01',
      createdAt: daysAgo(60),
      updatedAt: isoNow,
    },
  ];

  const patients: StoredPatient[] = [
    {
      id: 'pat-1',
      userId: 'user-pat-1',
      hospitalId: hospital.id,
      name: 'Samira Khan',
      age: 34,
      gender: 'FEMALE',
      phone: '+1 (555) 812-3344',
      address: '214 Oakwood Ave, Apt 4B',
      medicalHistory: 'Mild seasonal asthma, controlled hypertension (Lisinopril 10mg). No known drug allergies.',
      createdAt: daysAgo(45),
      updatedAt: isoNow,
    },
    {
      id: 'pat-2',
      hospitalId: hospital.id,
      name: 'Malik Hassan',
      age: 52,
      gender: 'MALE',
      phone: '+1 (555) 491-2201',
      address: '89 Cedar Lane',
      medicalHistory: 'Type 2 Diabetes Mellitus, hyperlipidemia. Allergic to Penicillin.',
      createdAt: daysAgo(30),
      updatedAt: isoNow,
    },
    {
      id: 'pat-3',
      hospitalId: hospital.id,
      name: 'Ayesha Noor',
      age: 28,
      gender: 'FEMALE',
      phone: '+1 (555) 602-7745',
      address: '1702 Maple Street',
      medicalHistory: 'Acute migraine history; no chronic medications.',
      createdAt: daysAgo(18),
      updatedAt: isoNow,
    },
    {
      id: 'pat-4',
      hospitalId: hospital.id,
      name: 'David Miller',
      age: 61,
      gender: 'MALE',
      phone: '+1 (555) 733-9012',
      address: '54 Harbor View Rd',
      medicalHistory: 'Atrial fibrillation on anticoagulation; routine INR monitoring.',
      createdAt: daysAgo(12),
      updatedAt: isoNow,
    },
    {
      id: 'pat-5',
      hospitalId: hospital.id,
      name: 'Fatima Zahra',
      age: 41,
      gender: 'FEMALE',
      phone: '+1 (555) 318-6650',
      address: '309 Pinecrest Ct',
      medicalHistory: 'Hypothyroidism on Levothyroxine 50mcg daily.',
      createdAt: daysAgo(5),
      updatedAt: isoNow,
    },
  ];

  const medicines: Medicine[] = [
    {
      id: 'med-1',
      name: 'Amoxicillin 500mg',
      description: 'Broad-spectrum penicillin antibiotic',
      price: 18.5,
      stock: 140,
      createdAt: daysAgo(90),
      updatedAt: isoNow,
    },
    {
      id: 'med-2',
      name: 'Lisinopril 10mg',
      description: 'ACE inhibitor for hypertension',
      price: 14.0,
      stock: 210,
      createdAt: daysAgo(90),
      updatedAt: isoNow,
    },
    {
      id: 'med-3',
      name: 'Metformin 850mg',
      description: 'First-line oral antihyperglycemic',
      price: 12.0,
      stock: 185,
      createdAt: daysAgo(90),
      updatedAt: isoNow,
    },
    {
      id: 'med-4',
      name: 'Atorvastatin 20mg',
      description: 'HMG-CoA reductase inhibitor for dyslipidemia',
      price: 22.0,
      stock: 160,
      createdAt: daysAgo(90),
      updatedAt: isoNow,
    },
    {
      id: 'med-5',
      name: 'Paracetamol 500mg',
      description: 'Analgesic and antipyretic',
      price: 6.5,
      stock: 420,
      createdAt: daysAgo(90),
      updatedAt: isoNow,
    },
    {
      id: 'med-6',
      name: 'Azithromycin 250mg',
      description: 'Macrolide antibiotic',
      price: 24.0,
      stock: 95,
      createdAt: daysAgo(90),
      updatedAt: isoNow,
    },
    {
      id: 'med-7',
      name: 'Omeprazole 20mg',
      description: 'Proton pump inhibitor for GERD',
      price: 15.0,
      stock: 230,
      createdAt: daysAgo(90),
      updatedAt: isoNow,
    },
    {
      id: 'med-8',
      name: 'Salbutamol Inhaler 100mcg',
      description: 'Short-acting beta-2 agonist bronchodilator',
      price: 28.0,
      stock: 64,
      createdAt: daysAgo(90),
      updatedAt: isoNow,
    },
  ];

  const doc1Info = {
    id: doctors[0].id,
    specialization: doctors[0].specialization,
    department: doctors[0].department,
    user: { id: doctors[0].userId, name: 'Dr. Sarah Jenkins' },
  };
  const doc2Info = {
    id: doctors[1].id,
    specialization: doctors[1].specialization,
    department: doctors[1].department,
    user: { id: doctors[1].userId, name: 'Dr. Aris Thorne' },
  };

  const appointments: StoredAppointment[] = [
    {
      id: 'appt-1',
      hospitalId: hospital.id,
      patientId: 'pat-1',
      doctorId: 'doc-1',
      appointmentDate: todayAt(9, 30),
      status: 'IN_QUEUE',
      symptoms: 'Mild chest tightness and blood pressure follow-up',
      notes: 'Vitals checked at triage.',
      createdAt: daysAgo(1),
      updatedAt: isoNow,
      patient: { id: 'pat-1', name: 'Samira Khan' },
      doctor: doc1Info,
    },
    {
      id: 'appt-2',
      hospitalId: hospital.id,
      patientId: 'pat-2',
      doctorId: 'doc-2',
      appointmentDate: todayAt(10, 0),
      status: 'CONFIRMED',
      symptoms: 'Elevated fasting blood glucose over 3 days',
      createdAt: daysAgo(1),
      updatedAt: isoNow,
      patient: { id: 'pat-2', name: 'Malik Hassan' },
      doctor: doc2Info,
    },
    {
      id: 'appt-3',
      hospitalId: hospital.id,
      patientId: 'pat-3',
      doctorId: 'doc-2',
      appointmentDate: todayAt(10, 30),
      status: 'PENDING',
      symptoms: 'Recurring frontal headache and photophobia',
      createdAt: isoNow,
      updatedAt: isoNow,
      patient: { id: 'pat-3', name: 'Ayesha Noor' },
      doctor: doc2Info,
    },
    {
      id: 'appt-4',
      hospitalId: hospital.id,
      patientId: 'pat-4',
      doctorId: 'doc-1',
      appointmentDate: todayAt(8, 45),
      status: 'COMPLETED',
      symptoms: 'Routine cardiology ECG & medication review',
      notes: 'Sinus rhythm stable, continue current regimen.',
      createdAt: daysAgo(2),
      updatedAt: isoNow,
      patient: { id: 'pat-4', name: 'David Miller' },
      doctor: doc1Info,
    },
    {
      id: 'appt-5',
      hospitalId: hospital.id,
      patientId: 'pat-5',
      doctorId: 'doc-2',
      appointmentDate: todayAt(11, 15),
      status: 'IN_QUEUE',
      symptoms: 'Persistent fatigue and dry cough',
      createdAt: isoNow,
      updatedAt: isoNow,
      patient: { id: 'pat-5', name: 'Fatima Zahra' },
      doctor: doc2Info,
    },
  ];

  const prescriptions: StoredPrescription[] = [
    {
      id: 'rx-1',
      hospitalId: hospital.id,
      patientId: 'pat-1',
      doctorId: 'doc-1',
      diagnosis: 'Essential Hypertension (Controlled)',
      instructions: 'Take with water every morning. Monitor home BP twice weekly.',
      createdAt: daysAgo(7),
      patient: { id: 'pat-1', name: 'Samira Khan' },
      doctor: { id: 'doc-1', user: { name: 'Dr. Sarah Jenkins' } },
      items: [
        {
          id: 'rxi-1',
          medicineId: 'med-2',
          dosage: '10mg once daily',
          quantity: 30,
          medicine: { id: 'med-2', name: 'Lisinopril 10mg' },
          administrations: [
            {
              id: 'adm-1',
              prescriptionItemId: 'rxi-1',
              nurseUserId: 'user-nurse-1',
              notes: 'Administered during morning check-in',
              administeredAt: todayAt(8, 50),
              nurse: { name: 'Elena Rostova' },
            },
          ],
        },
        {
          id: 'rxi-2',
          medicineId: 'med-8',
          dosage: '2 puffs as needed for wheezing',
          quantity: 1,
          medicine: { id: 'med-8', name: 'Salbutamol Inhaler 100mcg' },
          administrations: [],
        },
      ],
    },
    {
      id: 'rx-2',
      hospitalId: hospital.id,
      patientId: 'pat-2',
      doctorId: 'doc-2',
      diagnosis: 'Type 2 Diabetes Mellitus & Dyslipidemia',
      instructions: 'Take Metformin with meals to minimize GI discomfort.',
      createdAt: daysAgo(14),
      patient: { id: 'pat-2', name: 'Malik Hassan' },
      doctor: { id: 'doc-2', user: { name: 'Dr. Aris Thorne' } },
      items: [
        {
          id: 'rxi-3',
          medicineId: 'med-3',
          dosage: '850mg twice daily with meals',
          quantity: 60,
          medicine: { id: 'med-3', name: 'Metformin 850mg' },
          administrations: [],
        },
        {
          id: 'rxi-4',
          medicineId: 'med-4',
          dosage: '20mg at bedtime',
          quantity: 30,
          medicine: { id: 'med-4', name: 'Atorvastatin 20mg' },
          administrations: [],
        },
      ],
    },
  ];

  const vitals: StoredVitalSign[] = [
    {
      id: 'vit-1',
      hospitalId: hospital.id,
      patientId: 'pat-1',
      nurseUserId: 'user-nurse-1',
      systolicBloodPressure: 124,
      diastolicBloodPressure: 78,
      oxygenSaturation: 98,
      heartRate: 74,
      temperatureCelsius: 36.7,
      bloodGlucoseMgDl: 96,
      recordedAt: todayAt(8, 45),
      patient: { id: 'pat-1', name: 'Samira Khan' },
      nurse: { id: 'user-nurse-1', name: 'Elena Rostova' },
    },
    {
      id: 'vit-2',
      hospitalId: hospital.id,
      patientId: 'pat-2',
      nurseUserId: 'user-nurse-1',
      systolicBloodPressure: 136,
      diastolicBloodPressure: 86,
      oxygenSaturation: 97,
      heartRate: 82,
      temperatureCelsius: 36.9,
      bloodGlucoseMgDl: 158,
      recordedAt: todayAt(9, 10),
      patient: { id: 'pat-2', name: 'Malik Hassan' },
      nurse: { id: 'user-nurse-1', name: 'Elena Rostova' },
    },
  ];

  const billing: StoredBillingInvoice[] = [
    {
      id: 'inv-1001',
      hospitalId: hospital.id,
      patientId: 'pat-1',
      totalAmount: 113.0,
      paidAmount: 113.0,
      status: 'PAID',
      createdAt: todayAt(9, 5),
      updatedAt: todayAt(9, 5),
      patient: { id: 'pat-1', name: 'Samira Khan' },
      items: [
        {
          id: 'invi-1',
          description: 'Cardiology OPD Consultation',
          quantity: 1,
          unitPrice: 85.0,
          totalPrice: 85.0,
        },
        {
          id: 'invi-2',
          medicineId: 'med-8',
          description: 'Salbutamol Inhaler 100mcg',
          quantity: 1,
          unitPrice: 28.0,
          totalPrice: 28.0,
        },
      ],
    },
    {
      id: 'inv-1002',
      hospitalId: hospital.id,
      patientId: 'pat-4',
      totalAmount: 120.0,
      paidAmount: 120.0,
      status: 'PAID',
      createdAt: todayAt(8, 30),
      updatedAt: todayAt(8, 30),
      patient: { id: 'pat-4', name: 'David Miller' },
      items: [
        {
          id: 'invi-3',
          description: 'Cardiology Consultation & 12-Lead ECG',
          quantity: 1,
          unitPrice: 120.0,
          totalPrice: 120.0,
        },
      ],
    },
    {
      id: 'inv-1003',
      hospitalId: hospital.id,
      patientId: 'pat-2',
      totalAmount: 95.0,
      paidAmount: 0,
      status: 'PENDING',
      createdAt: todayAt(9, 40),
      updatedAt: todayAt(9, 40),
      patient: { id: 'pat-2', name: 'Malik Hassan' },
      items: [
        {
          id: 'invi-4',
          description: 'Internal Medicine Follow-up & HbA1c Panel',
          quantity: 1,
          unitPrice: 95.0,
          totalPrice: 95.0,
        },
      ],
    },
    {
      id: 'inv-1004',
      hospitalId: hospital.id,
      patientId: 'pat-1',
      totalAmount: 85.0,
      paidAmount: 85.0,
      status: 'PAID',
      createdAt: daysAgo(7),
      updatedAt: daysAgo(7),
      patient: { id: 'pat-1', name: 'Samira Khan' },
      items: [
        {
          id: 'invi-5',
          description: 'Initial Hypertension Assessment',
          quantity: 1,
          unitPrice: 85.0,
          totalPrice: 85.0,
        },
      ],
    },
  ];

  return {
    version: DB_VERSION,
    hospitals: [hospital],
    users,
    doctors,
    nurses,
    receptionists,
    patients,
    medicines,
    appointments,
    prescriptions,
    vitals,
    billing,
  };
}

function loadDb(): LocalDatabase {
  if (typeof window === 'undefined') {
    return createSeedDatabase();
  }
  const raw = localStorage.getItem(DB_STORAGE_KEY);
  if (!raw) {
    const seeded = createSeedDatabase();
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
  try {
    const parsed = JSON.parse(raw) as LocalDatabase;
    if (!parsed || parsed.version !== DB_VERSION || !Array.isArray(parsed.users)) {
      const seeded = createSeedDatabase();
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed;
  } catch {
    const seeded = createSeedDatabase();
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
}

function saveDb(db: LocalDatabase): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
}

export function resetDemoDatabase(): void {
  if (typeof window === 'undefined') return;
  const seeded = createSeedDatabase();
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seeded));
  localStorage.removeItem('accessToken');
  localStorage.removeItem('docnode_user');
}

function requireAuthUser(db: LocalDatabase): StoredUser {
  const user = getCurrentSessionUser(db);
  if (!user) {
    throw createHttpError(401, 'Session expired or unauthorized. Please sign in again.');
  }
  return user;
}

// ─── Local Engine Operations ─────────────────────────────────────────────────

export const localDb = {
  hospitals: {
    list(): HospitalWorkspace[] {
      return loadDb().hospitals;
    },
    register(data: {
      name: string;
      slug: string;
      address?: string;
      phone?: string;
      ownerName: string;
      email: string;
      password: string;
    }): AuthResponse & { hospital: HospitalWorkspace } {
      const db = loadDb();
      const email = data.email.trim().toLowerCase();
      const slug = data.slug.trim().toLowerCase();

      if (!data.name.trim() || !slug || !data.ownerName.trim() || !email || !data.password) {
        throw createHttpError(400, 'Please fill in all required workspace and owner fields.');
      }
      if (db.hospitals.some((h) => h.slug.toLowerCase() === slug)) {
        throw createHttpError(409, 'A hospital workspace with this slug already exists.');
      }
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        throw createHttpError(409, 'An account with this email already exists.');
      }

      const hospital: HospitalWorkspace = {
        id: generateId('hosp'),
        name: data.name.trim(),
        slug,
        address: data.address?.trim() || undefined,
        phone: data.phone?.trim() || undefined,
      };
      const now = new Date().toISOString();
      const user: StoredUser = {
        id: generateId('user'),
        email,
        password: data.password,
        name: data.ownerName.trim(),
        role: 'ADMIN',
        phone: data.phone?.trim() || null,
        createdAt: now,
        hospitalId: hospital.id,
        hospital: { name: hospital.name, slug: hospital.slug },
        doctorProfile: null,
        nurseProfile: null,
        receptionistProfile: null,
        patientProfile: null,
      };

      db.hospitals.push(hospital);
      db.users.push(user);
      saveDb(db);

      return {
        accessToken: makeToken(user.id),
        tokenType: 'Bearer',
        expiresIn: 86400,
        user: toPublicUser(user),
        hospital,
      };
    },
  },

  auth: {
    login(data: AuthLoginPayload): AuthResponse {
      const db = loadDb();
      const email = data.email.trim().toLowerCase();
      const user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user || user.password !== data.password) {
        throw createHttpError(401, 'Invalid email or password. Please verify your credentials.');
      }
      return {
        accessToken: makeToken(user.id),
        tokenType: 'Bearer',
        expiresIn: 86400,
        user: toPublicUser(user),
      };
    },

    register(data: RegisterPayload, isAdminStaffCreation = false): AuthResponse {
      const db = loadDb();
      const email = data.email.trim().toLowerCase();
      if (!data.name.trim() || !email || !data.password) {
        throw createHttpError(400, 'Name, email, and password are required.');
      }
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        throw createHttpError(409, 'An account with this email already exists.');
      }

      const hospital =
        db.hospitals.find((h) => h.id === data.hospitalId) ?? db.hospitals[0];
      if (!hospital) {
        throw createHttpError(400, 'Please select a valid hospital workspace.');
      }

      const role = data.role ?? 'PATIENT';
      const now = new Date().toISOString();
      const userId = generateId('user');

      let doctorProfile: { id: string } | null = null;
      let nurseProfile: { id: string } | null = null;
      let receptionistProfile: { id: string } | null = null;
      let patientProfile: { id: string } | null = null;

      if (role === 'DOCTOR') {
        const doctorId = generateId('doc');
        doctorProfile = { id: doctorId };
        db.doctors.push({
          id: doctorId,
          userId,
          hospitalId: hospital.id,
          specialization: data.specialization?.trim() || 'General Practice',
          department: data.department?.trim() || 'General Medicine',
          availability: 'Mon–Fri · 09:00–17:00',
          createdAt: now,
          updatedAt: now,
          user: { id: userId, name: data.name.trim() },
        });
      } else if (role === 'NURSE') {
        const nurseId = generateId('nurse');
        nurseProfile = { id: nurseId };
        db.nurses.push({
          id: nurseId,
          userId,
          hospitalId: hospital.id,
          department: data.department?.trim() || 'General Ward',
          shift: data.shift?.trim() || 'Day Shift',
          createdAt: now,
          updatedAt: now,
        });
      } else if (role === 'RECEPTIONIST') {
        const recId = generateId('rec');
        receptionistProfile = { id: recId };
        db.receptionists.push({
          id: recId,
          userId,
          hospitalId: hospital.id,
          deskNumber: data.deskNumber?.trim() || 'Front Desk',
          createdAt: now,
          updatedAt: now,
        });
      } else if (role === 'PATIENT') {
        const patId = generateId('pat');
        patientProfile = { id: patId };
        db.patients.push({
          id: patId,
          userId,
          hospitalId: hospital.id,
          name: data.name.trim(),
          age: Number.isFinite(data.age) && Number(data.age) >= 0 ? Number(data.age) : 30,
          gender: data.gender ?? 'OTHER',
          phone: data.phone?.trim() || '+1 (555) 000-0000',
          address: data.address?.trim() || undefined,
          medicalHistory: data.medicalHistory?.trim() || undefined,
          createdAt: now,
          updatedAt: now,
        });
      }

      const newUser: StoredUser = {
        id: userId,
        email,
        password: data.password,
        name: data.name.trim(),
        role,
        phone: data.phone?.trim() || null,
        createdAt: now,
        hospitalId: hospital.id,
        hospital: { name: hospital.name, slug: hospital.slug },
        doctorProfile,
        nurseProfile,
        receptionistProfile,
        patientProfile,
      };

      db.users.push(newUser);
      saveDb(db);

      return {
        accessToken: isAdminStaffCreation ? makeToken(userId) : makeToken(userId),
        tokenType: 'Bearer',
        expiresIn: 86400,
        user: toPublicUser(newUser),
      };
    },

    current(): BackendUser {
      const db = loadDb();
      const user = requireAuthUser(db);
      return toPublicUser(user);
    },
  },

  admin: {
    getUsers(): BackendUser[] {
      const db = loadDb();
      const user = requireAuthUser(db);
      return db.users
        .filter((u) => u.hospitalId === user.hospitalId)
        .map(toPublicUser);
    },
  },

  patients: {
    getAll(): Patient[] {
      const db = loadDb();
      const user = requireAuthUser(db);
      return db.patients.filter((p) => p.hospitalId === user.hospitalId);
    },
    getOne(id: string): Patient {
      const db = loadDb();
      const user = requireAuthUser(db);
      const patient = db.patients.find(
        (p) => p.id === id && p.hospitalId === user.hospitalId
      );
      if (!patient) throw createHttpError(404, 'Patient not found.');
      return patient;
    },
    create(data: CreatePatientDto): Patient {
      const db = loadDb();
      const user = requireAuthUser(db);
      const now = new Date().toISOString();
      const patient: StoredPatient = {
        id: generateId('pat'),
        hospitalId: user.hospitalId,
        name: data.name.trim(),
        age: Number(data.age),
        gender: data.gender,
        phone: data.phone.trim(),
        address: data.address?.trim() || undefined,
        medicalHistory: data.medicalHistory?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };
      db.patients.unshift(patient);
      saveDb(db);
      return patient;
    },
    update(
      id: string,
      data: Partial<Omit<Patient, 'id' | 'createdAt' | 'updatedAt'>>
    ): Patient {
      const db = loadDb();
      const user = requireAuthUser(db);
      const idx = db.patients.findIndex(
        (p) => p.id === id && p.hospitalId === user.hospitalId
      );
      if (idx === -1) throw createHttpError(404, 'Patient not found.');
      db.patients[idx] = {
        ...db.patients[idx],
        ...data,
        updatedAt: new Date().toISOString(),
      };
      saveDb(db);
      return db.patients[idx];
    },
    delete(id: string): void {
      const db = loadDb();
      const user = requireAuthUser(db);
      db.patients = db.patients.filter(
        (p) => !(p.id === id && p.hospitalId === user.hospitalId)
      );
      saveDb(db);
    },
  },

  doctors: {
    getAll(): Doctor[] {
      const db = loadDb();
      const user = requireAuthUser(db);
      return db.doctors.filter((d) => d.hospitalId === user.hospitalId);
    },
    getBookable(): Doctor[] {
      const db = loadDb();
      const user = getCurrentSessionUser(db);
      if (user) {
        return db.doctors.filter((d) => d.hospitalId === user.hospitalId);
      }
      return db.doctors;
    },
    getOne(id: string): Doctor {
      const db = loadDb();
      const user = requireAuthUser(db);
      const doctor = db.doctors.find(
        (d) => d.id === id && d.hospitalId === user.hospitalId
      );
      if (!doctor) throw createHttpError(404, 'Doctor not found.');
      return doctor;
    },
    create(data: Omit<Doctor, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): Doctor {
      const db = loadDb();
      const user = requireAuthUser(db);
      const now = new Date().toISOString();
      const doctor: StoredDoctor = {
        id: generateId('doc'),
        userId: user.id,
        hospitalId: user.hospitalId,
        specialization: data.specialization,
        department: data.department,
        availability: data.availability ?? 'Mon–Fri · 09:00–17:00',
        createdAt: now,
        updatedAt: now,
        user: data.user ?? { id: user.id, name: user.name },
      };
      db.doctors.push(doctor);
      saveDb(db);
      return doctor;
    },
    update(
      id: string,
      data: Partial<Omit<Doctor, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
    ): Doctor {
      const db = loadDb();
      const user = requireAuthUser(db);
      const idx = db.doctors.findIndex(
        (d) => d.id === id && d.hospitalId === user.hospitalId
      );
      if (idx === -1) throw createHttpError(404, 'Doctor not found.');
      db.doctors[idx] = {
        ...db.doctors[idx],
        ...data,
        updatedAt: new Date().toISOString(),
      };
      saveDb(db);
      return db.doctors[idx];
    },
    delete(id: string): void {
      const db = loadDb();
      const user = requireAuthUser(db);
      const doc = db.doctors.find(
        (d) => d.id === id && d.hospitalId === user.hospitalId
      );
      if (!doc) return;
      db.doctors = db.doctors.filter((d) => d.id !== id);
      db.users = db.users.filter((u) => u.id !== doc.userId);
      saveDb(db);
    },
  },

  nurses: {
    update(id: string, data: { department?: string; shift?: string }): StoredNurse {
      const db = loadDb();
      const user = requireAuthUser(db);
      const idx = db.nurses.findIndex(
        (n) => n.id === id && n.hospitalId === user.hospitalId
      );
      if (idx === -1) throw createHttpError(404, 'Nurse not found.');
      db.nurses[idx] = {
        ...db.nurses[idx],
        ...data,
        updatedAt: new Date().toISOString(),
      };
      saveDb(db);
      return db.nurses[idx];
    },
    delete(id: string): void {
      const db = loadDb();
      const user = requireAuthUser(db);
      const nurse = db.nurses.find(
        (n) => n.id === id && n.hospitalId === user.hospitalId
      );
      if (!nurse) return;
      db.nurses = db.nurses.filter((n) => n.id !== id);
      db.users = db.users.filter((u) => u.id !== nurse.userId);
      saveDb(db);
    },
    getVitals(patientId?: string): VitalSign[] {
      const db = loadDb();
      const user = requireAuthUser(db);
      return db.vitals.filter(
        (v) =>
          v.hospitalId === user.hospitalId &&
          (!patientId || v.patientId === patientId)
      );
    },
    createVitalSign(data: CreateVitalSignDto): VitalSign {
      const db = loadDb();
      const user = requireAuthUser(db);
      const patient = db.patients.find((p) => p.id === data.patientId);
      if (!patient) throw createHttpError(404, 'Patient not found.');
      const vital: StoredVitalSign = {
        id: generateId('vit'),
        hospitalId: user.hospitalId,
        patientId: data.patientId,
        nurseUserId: user.id,
        systolicBloodPressure: Number(data.systolicBloodPressure),
        diastolicBloodPressure: Number(data.diastolicBloodPressure),
        oxygenSaturation: Number(data.oxygenSaturation),
        heartRate: Number(data.heartRate),
        temperatureCelsius: Number(data.temperatureCelsius),
        bloodGlucoseMgDl: Number(data.bloodGlucoseMgDl),
        recordedAt: new Date().toISOString(),
        patient: { id: patient.id, name: patient.name },
        nurse: { id: user.id, name: user.name },
      };
      db.vitals.unshift(vital);
      saveDb(db);
      return vital;
    },
    getMedicationOrders(patientId?: string): Prescription[] {
      const db = loadDb();
      const user = requireAuthUser(db);
      return db.prescriptions.filter(
        (rx) =>
          rx.hospitalId === user.hospitalId &&
          (!patientId || rx.patientId === patientId)
      );
    },
    recordMedicationAdministration(
      data: CreateMedicationAdministrationDto
    ): { id: string; prescriptionItemId: string; administeredAt: string } {
      const db = loadDb();
      const user = requireAuthUser(db);
      const administeredAt = new Date().toISOString();
      const adminId = generateId('adm');

      let found = false;
      for (const rx of db.prescriptions) {
        if (rx.hospitalId !== user.hospitalId || !rx.items) continue;
        for (const item of rx.items) {
          if (item.id === data.prescriptionItemId) {
            item.administrations = item.administrations ?? [];
            item.administrations.unshift({
              id: adminId,
              prescriptionItemId: data.prescriptionItemId,
              nurseUserId: user.id,
              notes: data.notes ?? null,
              administeredAt,
              nurse: { name: user.name },
            });
            found = true;
            break;
          }
        }
        if (found) break;
      }

      if (!found) {
        throw createHttpError(404, 'Prescription item not found.');
      }
      saveDb(db);
      return {
        id: adminId,
        prescriptionItemId: data.prescriptionItemId,
        administeredAt,
      };
    },
  },

  receptionists: {
    update(id: string, data: { deskNumber?: string }): StoredReceptionist {
      const db = loadDb();
      const user = requireAuthUser(db);
      const idx = db.receptionists.findIndex(
        (r) => r.id === id && r.hospitalId === user.hospitalId
      );
      if (idx === -1) throw createHttpError(404, 'Receptionist not found.');
      db.receptionists[idx] = {
        ...db.receptionists[idx],
        ...data,
        updatedAt: new Date().toISOString(),
      };
      saveDb(db);
      return db.receptionists[idx];
    },
    delete(id: string): void {
      const db = loadDb();
      const user = requireAuthUser(db);
      const rec = db.receptionists.find(
        (r) => r.id === id && r.hospitalId === user.hospitalId
      );
      if (!rec) return;
      db.receptionists = db.receptionists.filter((r) => r.id !== id);
      db.users = db.users.filter((u) => u.id !== rec.userId);
      saveDb(db);
    },
  },

  appointments: {
    getAll(): Appointment[] {
      const db = loadDb();
      const user = requireAuthUser(db);
      const scoped = db.appointments.filter((a) => a.hospitalId === user.hospitalId);
      if (user.role === 'PATIENT' && user.patientProfile?.id) {
        return scoped.filter((a) => a.patientId === user.patientProfile?.id);
      }
      return scoped;
    },
    getOne(id: string): Appointment {
      const db = loadDb();
      const user = requireAuthUser(db);
      const appt = db.appointments.find(
        (a) => a.id === id && a.hospitalId === user.hospitalId
      );
      if (!appt) throw createHttpError(404, 'Appointment not found.');
      return appt;
    },
    create(data: CreateAppointmentDto): Appointment {
      const db = loadDb();
      const user = requireAuthUser(db);
      const patient = db.patients.find((p) => p.id === data.patientId);
      const doctor = db.doctors.find((d) => d.id === data.doctorId);
      if (!patient) throw createHttpError(404, 'Selected patient was not found.');
      if (!doctor) throw createHttpError(404, 'Selected doctor was not found.');

      const now = new Date().toISOString();
      const initialStatus: AppointmentStatus =
        user.role === 'PATIENT' ? 'PENDING' : 'IN_QUEUE';

      const appointment: StoredAppointment = {
        id: generateId('appt'),
        hospitalId: user.hospitalId,
        patientId: patient.id,
        doctorId: doctor.id,
        appointmentDate: data.appointmentDate,
        status: initialStatus,
        symptoms: data.symptoms,
        notes: data.notes,
        createdAt: now,
        updatedAt: now,
        patient: { id: patient.id, name: patient.name },
        doctor: {
          id: doctor.id,
          specialization: doctor.specialization,
          department: doctor.department,
          user: {
            id: doctor.userId,
            name: doctor.user?.name ?? 'Assigned Doctor',
          },
        },
      };
      db.appointments.unshift(appointment);
      saveDb(db);
      return appointment;
    },
    updateStatus(id: string, status: AppointmentStatus): Appointment {
      const db = loadDb();
      const user = requireAuthUser(db);
      const idx = db.appointments.findIndex(
        (a) => a.id === id && a.hospitalId === user.hospitalId
      );
      if (idx === -1) throw createHttpError(404, 'Appointment not found.');
      db.appointments[idx] = {
        ...db.appointments[idx],
        status,
        updatedAt: new Date().toISOString(),
      };
      saveDb(db);
      return db.appointments[idx];
    },
  },

  prescriptions: {
    getAll(): Prescription[] {
      const db = loadDb();
      const user = requireAuthUser(db);
      const scoped = db.prescriptions.filter((p) => p.hospitalId === user.hospitalId);
      if (user.role === 'PATIENT' && user.patientProfile?.id) {
        return scoped.filter((p) => p.patientId === user.patientProfile?.id);
      }
      return scoped;
    },
    getOne(id: string): Prescription {
      const db = loadDb();
      const user = requireAuthUser(db);
      const rx = db.prescriptions.find(
        (p) => p.id === id && p.hospitalId === user.hospitalId
      );
      if (!rx) throw createHttpError(404, 'Prescription not found.');
      return rx;
    },
    create(data: CreatePrescriptionDto): Prescription {
      const db = loadDb();
      const user = requireAuthUser(db);
      const patient = db.patients.find((p) => p.id === data.patientId);
      if (!patient) throw createHttpError(404, 'Patient not found.');

      const doctor = db.doctors.find((d) => d.userId === user.id) ?? db.doctors[0];
      const now = new Date().toISOString();

      const prescription: StoredPrescription = {
        id: generateId('rx'),
        hospitalId: user.hospitalId,
        patientId: patient.id,
        doctorId: doctor?.id ?? user.doctorProfile?.id ?? 'doc-1',
        diagnosis: data.diagnosis,
        instructions: data.instructions,
        createdAt: now,
        patient: { id: patient.id, name: patient.name },
        doctor: {
          id: doctor?.id ?? 'doc-1',
          user: { name: doctor?.user?.name ?? user.name },
        },
        items: data.items.map((item) => {
          const med = db.medicines.find((m) => m.id === item.medicineId);
          return {
            id: generateId('rxi'),
            medicineId: item.medicineId,
            dosage: item.dosage,
            quantity: item.quantity,
            medicine: { id: item.medicineId, name: med?.name ?? 'Medication' },
            administrations: [],
          };
        }),
      };

      db.prescriptions.unshift(prescription);
      saveDb(db);
      return prescription;
    },
  },

  medicines: {
    getAll(): Medicine[] {
      return loadDb().medicines;
    },
  },

  billing: {
    getAll(): BillingInvoice[] {
      const db = loadDb();
      const user = requireAuthUser(db);
      const scoped = db.billing.filter((b) => b.hospitalId === user.hospitalId);
      if (user.role === 'PATIENT' && user.patientProfile?.id) {
        return scoped.filter((b) => b.patientId === user.patientProfile?.id);
      }
      return scoped;
    },
    getOne(id: string): BillingInvoice {
      const db = loadDb();
      const user = requireAuthUser(db);
      const inv = db.billing.find(
        (b) => b.id === id && b.hospitalId === user.hospitalId
      );
      if (!inv) throw createHttpError(404, 'Invoice not found.');
      return inv;
    },
    createInvoice(data: CreateBillingDto): BillingInvoice {
      const db = loadDb();
      const user = requireAuthUser(db);
      const patient = db.patients.find((p) => p.id === data.patientId);
      if (!patient) throw createHttpError(404, 'Patient not found.');

      const now = new Date().toISOString();
      const items = data.items.map((item) => {
        const med = item.medicineId
          ? db.medicines.find((m) => m.id === item.medicineId)
          : undefined;
        const unitPrice = item.unitPrice ?? med?.price ?? 50;
        const totalPrice = Number((unitPrice * item.quantity).toFixed(2));
        return {
          id: generateId('invi'),
          medicineId: item.medicineId,
          description: item.description ?? med?.name ?? 'Clinical service',
          quantity: item.quantity,
          unitPrice,
          totalPrice,
        };
      });

      const totalAmount = Number(
        items.reduce((sum, i) => sum + i.totalPrice, 0).toFixed(2)
      );
      const paidAmount = Number((data.paidAmount ?? totalAmount).toFixed(2));
      const status =
        data.status ?? (paidAmount >= totalAmount ? 'PAID' : 'PENDING');

      const invoice: StoredBillingInvoice = {
        id: generateId('inv'),
        hospitalId: user.hospitalId,
        patientId: patient.id,
        totalAmount,
        paidAmount,
        status,
        createdAt: now,
        updatedAt: now,
        patient: { id: patient.id, name: patient.name },
        items,
      };

      db.billing.unshift(invoice);
      saveDb(db);
      return invoice;
    },
  },

  ai: {
    summarize(patientId: string, prompt?: string): { patientId: string; summary: string } {
      const db = loadDb();
      const patient = db.patients.find((p) => p.id === patientId);
      if (!patient) {
        return {
          patientId,
          summary: 'Patient record summary is ready. Review recent vitals, active prescriptions, and chief complaint prior to consultation.',
        };
      }
      const rxList = db.prescriptions.filter((r) => r.patientId === patientId);
      const latestVitals = db.vitals.find((v) => v.patientId === patientId);
      const latestAppt = db.appointments.find((a) => a.patientId === patientId);

      const vitalsText = latestVitals
        ? `BP ${latestVitals.systolicBloodPressure}/${latestVitals.diastolicBloodPressure} mmHg, HR ${latestVitals.heartRate} bpm, SpO2 ${latestVitals.oxygenSaturation}%, Temp ${latestVitals.temperatureCelsius}°C, Glucose ${latestVitals.bloodGlucoseMgDl} mg/dL`
        : 'No vitals recorded for current visit yet';
      const medsText = rxList.length
        ? rxList
            .flatMap((r) => r.items?.map((i) => `${i.medicine?.name ?? 'Medication'} (${i.dosage})`) ?? [])
            .join('; ')
        : 'No active prescriptions on file';

      const summary = [
        `CLINICAL SUMMARY — ${patient.name} (${patient.age}y, ${patient.gender})`,
        `• History: ${patient.medicalHistory || 'No significant chronic history documented.'}`,
        `• Current Visit: ${latestAppt?.symptoms || prompt || 'Routine outpatient evaluation.'}`,
        `• Latest Vitals: ${vitalsText}`,
        `• Active Medications: ${medsText}`,
        `• Clinical Focus: Verify medication adherence, assess symptom progression, and update care plan.`,
      ].join('\n');

      return { patientId, summary };
    },

    draftClinicalNote(patientId: string, prompt?: string): { patientId: string; draft: string } {
      const db = loadDb();
      const patient = db.patients.find((p) => p.id === patientId);
      const latestAppt = db.appointments.find((a) => a.patientId === patientId);
      const latestVitals = db.vitals.find((v) => v.patientId === patientId);

      const name = patient?.name ?? 'Patient';
      const ageGender = patient ? `${patient.age} y/o ${patient.gender.toLowerCase()}` : 'adult patient';
      const cc = latestAppt?.symptoms || prompt || 'outpatient follow-up';
      const vitalsLine = latestVitals
        ? `BP ${latestVitals.systolicBloodPressure}/${latestVitals.diastolicBloodPressure} mmHg, HR ${latestVitals.heartRate} bpm, SpO2 ${latestVitals.oxygenSaturation}%, Temp ${latestVitals.temperatureCelsius}°C.`
        : 'Vitals stable at check-in.';

      const draft = [
        `SOAP NOTE DRAFT — ${name}`,
        `S (Subjective): ${name} is a ${ageGender} presenting with ${cc}. History: ${patient?.medicalHistory || 'Unremarkable'}.`,
        `O (Objective): Alert and oriented x3. ${vitalsLine} No acute respiratory distress.`,
        `A (Assessment): Stable clinical presentation consistent with ${cc}; continue monitoring.`,
        `P (Plan): 1. Continue/adjust targeted pharmacotherapy. 2. Patient education on red-flag symptoms. 3. Follow up in 2 weeks or sooner if symptoms worsen.`,
      ].join('\n\n');

      return { patientId, draft };
    },

    copilot(patientId: string, prompt: string): { patientId: string; response: string } {
      const db = loadDb();
      const patient = db.patients.find((p) => p.id === patientId);
      const name = patient?.name ?? 'the selected patient';
      const history = patient?.medicalHistory ? ` Given their history (${patient.medicalHistory}),` : '';
      return {
        patientId,
        response: `Clinical Co-Pilot insight for ${name}:${history} regarding "${prompt}" — recommend correlating with today's vital signs, reviewing current prescriptions for potential interactions, and documenting clear return precautions in the visit note.`,
      };
    },

    nurseCopilot(patientId: string, prompt: string): { patientId: string; response: string } {
      const db = loadDb();
      const patient = db.patients.find((p) => p.id === patientId);
      const latestVitals = db.vitals.find((v) => v.patientId === patientId);
      const name = patient?.name ?? 'the patient';
      const vitalsNote = latestVitals
        ? ` Latest recorded vitals: BP ${latestVitals.systolicBloodPressure}/${latestVitals.diastolicBloodPressure}, HR ${latestVitals.heartRate}, SpO2 ${latestVitals.oxygenSaturation}%.`
        : '';
      return {
        patientId,
        response: `Nursing Co-Pilot guidance for ${name}:${vitalsNote} For "${prompt}", confirm patient identifiers before medication administration, re-assess vitals if symptomatic, and escalate any acute changes to the attending physician.`,
      };
    },

    receptionistCopilot(task: ReceptionistAiTask): { task: ReceptionistAiTask; response: string } {
      const templates: Record<ReceptionistAiTask, string> = {
        APPOINTMENT_REMINDER:
          'Hello! This is a friendly reminder from DocNode General Hospital about your upcoming appointment tomorrow. Please arrive 15 minutes early with a valid photo ID and any current medication list.',
        APPOINTMENT_CONFIRMATION:
          'Your appointment at DocNode General Hospital is confirmed. Please check in at Front Desk 01 upon arrival. Reply or call our front desk if you need to adjust your slot.',
        RESCHEDULING_GUIDANCE:
          'We would be happy to reschedule your visit. Please share your preferred date and time window (morning or afternoon), and we will assign the next available slot with your care team.',
        CHECK_IN_INSTRUCTIONS:
          'Welcome to DocNode General Hospital! Please present your photo ID at Front Desk 01, verify your contact details, and take a seat in the OPD waiting area. Our triage nurse will call you shortly.',
        BILLING_PROCESS_EXPLANATION:
          'Consultation fees are collected at check-in, and an itemized PDF receipt is issued immediately. Any additional lab or pharmacy charges are settled after your consultation at Front Desk 01.',
        REGISTRATION_CHECKLIST:
          'New Patient Registration Checklist:\n1. Full legal name, date of birth/age, and gender\n2. Active phone number and residential address\n3. Brief medical history and known allergies\n4. Preferred doctor or department\n5. Consultation fee settlement & receipt issuance',
      } as Record<ReceptionistAiTask, string>;

      return {
        task,
        response: templates[task] ?? 'Administrative template ready for front-desk use.',
      };
    },
  },
};
