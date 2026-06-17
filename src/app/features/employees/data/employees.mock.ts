import { EmployeeListItem, MonthPresence } from '../models';

/**
 * Dataset dipendenti per la vista operativa. `id`/`name`/`role` combaciano con
 * `MOCK_EMPLOYEES` (shared/domain) e gli `assignments` con i team di
 * `MOCK_PROJECT_LIST`, così che colori, nomi e coinvolgimenti restino coerenti
 * tra Employees, Projects, Scheduler e Riconciliazione.
 *
 * Mock realistici rispetto alla data odierna di riferimento 2026-06-16. Gli
 * stati contrattuali sono PRECALCOLATI qui (data layer): 7 attivi, 2 in
 * scadenza (fine entro ~60gg), 1 scaduto, 1 sospeso — per esercitare tutti i
 * badge di stato e gli indicatori di disponibilità.
 */
const MONTHS = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu'];
const presence = (...rates: number[]): MonthPresence[] =>
  rates.map((rate, i) => ({ label: MONTHS[i] ?? '', rate }));

export const MOCK_EMPLOYEE_LIST: EmployeeListItem[] = [
  {
    id: 1,
    name: 'Mario Rossi',
    role: 'Frontend Developer',
    department: 'Ingegneria SW',
    employeeCode: 'TN-0001',
    availability: 'available',
    contract: { type: 'permanent', start: '2021-03-01', end: null, weeklyHours: 40, status: 'active' },
    attendance: { rate: 96, workedDays: 19, expectedDays: 20, monthly: presence(94, 97, 95, 98, 96, 96), trend: 'up' },
    absence: { vacationDays: 8, sickDays: 2, otherDays: 1 },
    involvement: {
      activeProjects: 3,
      assignments: [
        { projectCode: 'ALPHA', projectName: 'Alpha Pro', category: 'sviluppo', allocation: 50 },
        { projectCode: 'VBI', projectName: 'Vision BI', category: 'sviluppo', allocation: 30 },
        { projectCode: 'EHLT', projectName: 'E-Health Portal', category: 'sviluppo', allocation: 20 },
      ],
    },
  },
  {
    id: 2,
    name: 'Luigi Verdi',
    role: 'AI Researcher',
    department: 'Ricerca & Sviluppo',
    employeeCode: 'TN-0002',
    availability: 'partial',
    contract: { type: 'fixed-term', start: '2024-09-01', end: '2026-07-31', weeklyHours: 40, status: 'expiring' },
    attendance: { rate: 88, workedDays: 18, expectedDays: 20, monthly: presence(82, 85, 90, 87, 86, 88), trend: 'up' },
    absence: { vacationDays: 5, sickDays: 4, otherDays: 2 },
    involvement: {
      activeProjects: 3,
      assignments: [
        { projectCode: 'RDLAB', projectName: 'R&D Labs', category: 'ricerca', allocation: 60 },
        { projectCode: 'GREEN', projectName: 'Green Energy Suite', category: 'ricerca', allocation: 25 },
        { projectCode: 'SCAI', projectName: 'Supply Chain AI', category: 'ricerca', allocation: 15 },
      ],
    },
  },
  {
    id: 3,
    name: 'Giovanni Gialli',
    role: 'Backend Developer',
    department: 'Ingegneria SW',
    employeeCode: 'TN-0003',
    availability: 'available',
    contract: { type: 'permanent', start: '2019-11-15', end: null, weeklyHours: 40, status: 'active' },
    attendance: { rate: 92, workedDays: 18, expectedDays: 20, monthly: presence(90, 91, 93, 89, 94, 92), trend: 'flat' },
    absence: { vacationDays: 10, sickDays: 1, otherDays: 3 },
    involvement: {
      activeProjects: 3,
      assignments: [
        { projectCode: 'CRM-EVO', projectName: 'CRM Evolution', category: 'sviluppo', allocation: 40 },
        { projectCode: 'DHUB', projectName: 'DataHub', category: 'ricerca', allocation: 35 },
        { projectCode: 'SMLOG', projectName: 'Smart Logistics', category: 'sviluppo', allocation: 25 },
      ],
    },
  },
  {
    id: 4,
    name: 'Anna Bianchi',
    role: 'UX/UI Designer',
    department: 'Design',
    employeeCode: 'TN-0004',
    availability: 'available',
    contract: { type: 'permanent', start: '2022-01-10', end: null, weeklyHours: 38, status: 'active' },
    attendance: { rate: 99, workedDays: 20, expectedDays: 20, monthly: presence(97, 98, 99, 99, 100, 99), trend: 'up' },
    absence: { vacationDays: 6, sickDays: 0, otherDays: 1 },
    involvement: {
      activeProjects: 3,
      assignments: [
        { projectCode: 'VBI', projectName: 'Vision BI', category: 'sviluppo', allocation: 45 },
        { projectCode: 'NPORT', projectName: 'Next Portal', category: 'ricerca', allocation: 35 },
        { projectCode: 'MBANK', projectName: 'Mobile Banking', category: 'sviluppo', allocation: 20 },
      ],
    },
  },
  {
    id: 5,
    name: 'Francesca Neri',
    role: 'Backend Developer',
    department: 'Ingegneria SW',
    employeeCode: 'TN-0005',
    availability: 'partial',
    contract: { type: 'fixed-term', start: '2024-06-01', end: '2026-08-10', weeklyHours: 40, status: 'expiring' },
    attendance: { rate: 90, workedDays: 18, expectedDays: 20, monthly: presence(88, 86, 91, 90, 92, 90), trend: 'up' },
    absence: { vacationDays: 4, sickDays: 3, otherDays: 2 },
    involvement: {
      activeProjects: 3,
      assignments: [
        { projectCode: 'CRM-EVO', projectName: 'CRM Evolution', category: 'sviluppo', allocation: 50 },
        { projectCode: 'SLAB', projectName: 'SecureLab', category: 'ricerca', allocation: 30 },
        { projectCode: 'MBANK', projectName: 'Mobile Banking', category: 'sviluppo', allocation: 20 },
      ],
    },
  },
  {
    id: 6,
    name: 'Paolo Blu',
    role: 'Data Engineer',
    department: 'Data & Analytics',
    employeeCode: 'TN-0006',
    availability: 'available',
    contract: { type: 'permanent', start: '2020-05-20', end: null, weeklyHours: 40, status: 'active' },
    attendance: { rate: 94, workedDays: 19, expectedDays: 20, monthly: presence(93, 95, 92, 94, 95, 94), trend: 'flat' },
    absence: { vacationDays: 9, sickDays: 2, otherDays: 0 },
    involvement: {
      activeProjects: 3,
      assignments: [
        { projectCode: 'DHUB', projectName: 'DataHub', category: 'ricerca', allocation: 35 },
        { projectCode: 'IOTP', projectName: 'IoT Platform', category: 'sviluppo', allocation: 35 },
        { projectCode: 'GREEN', projectName: 'Green Energy Suite', category: 'ricerca', allocation: 30 },
      ],
    },
  },
  {
    id: 7,
    name: 'Marco Esposito',
    role: 'Security Engineer',
    department: 'Security',
    employeeCode: 'TN-0007',
    availability: 'unavailable',
    contract: { type: 'permanent', start: '2018-02-01', end: null, weeklyHours: 40, status: 'suspended' },
    attendance: { rate: 0, workedDays: 0, expectedDays: 20, monthly: presence(78, 80, 40, 0, 0, 0), trend: 'down' },
    absence: { vacationDays: 2, sickDays: 12, otherDays: 5 },
    involvement: {
      activeProjects: 2,
      assignments: [
        { projectCode: 'SLAB', projectName: 'SecureLab', category: 'ricerca', allocation: 50 },
        { projectCode: 'IOTP', projectName: 'IoT Platform', category: 'sviluppo', allocation: 30 },
      ],
    },
  },
  {
    id: 8,
    name: 'Sara Romano',
    role: 'UX/UI Designer',
    department: 'Design',
    employeeCode: 'TN-0008',
    availability: 'available',
    contract: { type: 'apprenticeship', start: '2025-03-01', end: '2027-03-01', weeklyHours: 36, status: 'active' },
    attendance: { rate: 97, workedDays: 19, expectedDays: 20, monthly: presence(95, 96, 98, 97, 96, 97), trend: 'up' },
    absence: { vacationDays: 3, sickDays: 1, otherDays: 1 },
    involvement: {
      activeProjects: 3,
      assignments: [
        { projectCode: 'ALPHA', projectName: 'Alpha Pro', category: 'sviluppo', allocation: 40 },
        { projectCode: 'NPORT', projectName: 'Next Portal', category: 'ricerca', allocation: 35 },
        { projectCode: 'EHLT', projectName: 'E-Health Portal', category: 'sviluppo', allocation: 25 },
      ],
    },
  },
  {
    id: 9,
    name: 'Elena Ferri',
    role: 'Full Stack Developer',
    department: 'Ingegneria SW',
    employeeCode: 'TN-0009',
    availability: 'partial',
    contract: { type: 'permanent', start: '2021-09-01', end: null, weeklyHours: 40, status: 'active' },
    attendance: { rate: 91, workedDays: 18, expectedDays: 20, monthly: presence(89, 90, 92, 91, 93, 91), trend: 'flat' },
    absence: { vacationDays: 7, sickDays: 2, otherDays: 4 },
    involvement: {
      activeProjects: 4,
      assignments: [
        { projectCode: 'VBI', projectName: 'Vision BI', category: 'sviluppo', allocation: 30 },
        { projectCode: 'IOTP', projectName: 'IoT Platform', category: 'sviluppo', allocation: 30 },
        { projectCode: 'HRAN', projectName: 'HR Analytics', category: 'ricerca', allocation: 25 },
        { projectCode: 'SCAI', projectName: 'Supply Chain AI', category: 'ricerca', allocation: 15 },
      ],
    },
  },
  {
    id: 10,
    name: 'Luca Costa',
    role: 'DevOps Engineer',
    department: 'Operations',
    employeeCode: 'TN-0010',
    availability: 'unavailable',
    contract: { type: 'consultant', start: '2023-04-01', end: '2026-05-31', weeklyHours: 40, status: 'expired' },
    attendance: { rate: 0, workedDays: 0, expectedDays: 20, monthly: presence(85, 88, 86, 84, 30, 0), trend: 'down' },
    absence: { vacationDays: 1, sickDays: 0, otherDays: 0 },
    involvement: {
      activeProjects: 2,
      assignments: [
        { projectCode: 'SMLOG', projectName: 'Smart Logistics', category: 'sviluppo', allocation: 50 },
        { projectCode: 'DHUB', projectName: 'DataHub', category: 'ricerca', allocation: 30 },
      ],
    },
  },
  {
    id: 11,
    name: 'Marta Conti',
    role: 'AI Researcher',
    department: 'Ricerca & Sviluppo',
    employeeCode: 'TN-0011',
    availability: 'available',
    contract: { type: 'permanent', start: '2020-10-01', end: null, weeklyHours: 40, status: 'active' },
    attendance: { rate: 95, workedDays: 19, expectedDays: 20, monthly: presence(94, 93, 96, 95, 97, 95), trend: 'up' },
    absence: { vacationDays: 8, sickDays: 1, otherDays: 2 },
    involvement: {
      activeProjects: 3,
      assignments: [
        { projectCode: 'RDLAB', projectName: 'R&D Labs', category: 'ricerca', allocation: 45 },
        { projectCode: 'VBI', projectName: 'Vision BI', category: 'sviluppo', allocation: 30 },
        { projectCode: 'HRAN', projectName: 'HR Analytics', category: 'ricerca', allocation: 25 },
      ],
    },
  },
];
