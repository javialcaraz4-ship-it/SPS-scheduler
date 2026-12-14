import type { Coach, School, Shift } from '../types';

// ── Helpers ─────────────────────────────────────────────────────────────────

function parseTime(t: string): string {
  // "3:35pm" → "15:35"
  const m = t.trim().match(/^(\d+):(\d+)(am|pm)$/i);
  if (!m) return t;
  let h = parseInt(m[1]);
  const min = m[2];
  const period = m[3].toLowerCase();
  if (period === 'pm' && h !== 12) h += 12;
  if (period === 'am' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${min}`;
}

function toISO(month: number, day: number, year: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Parse "10/12, 11/23" strings into ISO date arrays. Dates ≥ 8 are assumed 2026, Jan–Jul 2027 otherwise.
function parseNoDates(str: string, baseYear = 2026): string[] {
  if (!str || str.trim() === '') return [];
  return str.split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const [m, d] = s.split('/').map(Number);
    const year = m >= 8 ? baseYear : baseYear + 1;
    return toISO(m, d, year);
  });
}

const DOW_MAP: Record<string, number> = {
  Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6,
};

let _idSeq = 1;
function id(prefix: string) { return `${prefix}_${String(_idSeq++).padStart(4, '0')}`; }

/** Expand a recurring program into individual Shift records. */
function expandShifts(opts: {
  schoolId: string;
  coachId: string | null;
  sport: Shift['sport'];
  dayOfWeek: string; // 'Monday', etc.
  startDate: string; // ISO
  endDate: string;   // ISO
  startTime: string; // "3:35pm"
  endTime: string;
  noClass: string;   // "10/12, 11/23"
  payRate?: number;
  notes?: string;
  status?: Shift['status'];
}): Shift[] {
  const dow = DOW_MAP[opts.dayOfWeek];
  const noDates = new Set(parseNoDates(opts.noClass));
  const start = new Date(opts.startDate + 'T12:00:00Z');
  const end = new Date(opts.endDate + 'T12:00:00Z');
  const shifts: Shift[] = [];
  const cur = new Date(start);
  // advance to first matching DOW
  while (cur.getUTCDay() !== dow) cur.setUTCDate(cur.getUTCDate() + 1);
  while (cur <= end) {
    const iso = cur.toISOString().slice(0, 10);
    if (!noDates.has(iso)) {
      shifts.push({
        id: id('sh'),
        schoolId: opts.schoolId,
        coachId: opts.coachId,
        sport: opts.sport,
        date: iso,
        startTime: parseTime(opts.startTime),
        endTime: parseTime(opts.endTime),
        status: opts.status ?? 'Scheduled',
        payRate: opts.payRate ?? 20,
        notes: opts.notes ?? '',
      });
    }
    cur.setUTCDate(cur.getUTCDate() + 7);
  }
  return shifts;
}

// ── Schools ──────────────────────────────────────────────────────────────────

export const schools: School[] = [
  { id: 'sc_gissv',    name: 'GISSV Mountain View', address: '', contactName: '', contactEmail: '', programType: ['Soccer', 'Cheerleading'], notes: '', active: true },
  { id: 'sc_lakeside', name: 'Lakeside',             address: '', contactName: '', contactEmail: '', programType: ['Soccer'], notes: '', active: true },
  { id: 'sc_northstar',name: 'North Star',           address: '', contactName: '', contactEmail: '', programType: ['Soccer'], notes: '', active: true },
  { id: 'sc_whiteoaks',name: 'White Oaks',           address: '', contactName: '', contactEmail: '', programType: ['Soccer', 'Basketball'], notes: '', active: true },
  { id: 'sc_gabmis',   name: 'Gabriela Mistral',     address: '', contactName: '', contactEmail: '', programType: ['Soccer', 'Basketball'], notes: '', active: true },
  { id: 'sc_ycis',     name: 'YCIS',                 address: '', contactName: '', contactEmail: '', programType: ['Basketball', 'Soccer', 'Tennis'], notes: '', active: true },
  { id: 'sc_laslom',   name: 'Las Lomitas',          address: '', contactName: '', contactEmail: '', programType: ['Basketball'], notes: '', active: true },
  { id: 'sc_bowman',   name: 'Bowman',               address: '', contactName: '', contactEmail: '', programType: ['Basketball'], notes: '', active: true },
  { id: 'sc_synapse',  name: 'Synapse',              address: '', contactName: '', contactEmail: '', programType: ['Basketball'], notes: '', active: true },
  { id: 'sc_svis_c',   name: 'SVIS (Clarke)',        address: '2086 Clarke Ave Building B, East Palo Alto, CA 94303', contactName: '', contactEmail: '', programType: ['Basketball'], notes: '', active: true },
  { id: 'sc_sanmig',   name: 'San Miguel',           address: '', contactName: '', contactEmail: '', programType: ['Basketball'], notes: '', active: true },
  { id: 'sc_lascuola', name: 'La Scuola (SF)',       address: '', contactName: '', contactEmail: '', programType: ['Basketball', 'Soccer'], notes: '', active: true },
  { id: 'sc_bhcs',     name: 'BHCS Foster City',     address: 'Edgewater Blvd and Dorado Ln tennis courts, Foster City', contactName: '', contactEmail: '', programType: ['Basketball', 'Tennis'], notes: '', active: true },
  { id: 'sc_oakknoll', name: 'Oak Knoll',            address: '', contactName: '', contactEmail: '', programType: ['Basketball'], notes: '', active: true },
  { id: 'sc_svis_co',  name: 'SVIS (Cohn)',          address: '151 Laura Ln, Palo Alto, CA 94303', contactName: '', contactEmail: '', programType: ['Soccer', 'Basketball'], notes: '', active: true },
  { id: 'sc_bentley',  name: 'Bentley School',       address: '151 Laura Ln, Palo Alto, CA 94303', contactName: 'Breyana (until Dec 9), then Greg', contactEmail: '', programType: ['Multi-Sport', 'Cheerleading', 'Volleyball'], notes: 'Winter 2026-27, Tuesdays: cheer 3:15-4:15 (K-4) then volleyball 4:15-5:15 (grades 3-5). Blacktop, indoor backup in the tent or gym. ADDRESS UNCONFIRMED: the address above is from the fall board and looked copied from SVIS Cohn. Winter dates came from Javi and are PENDING confirmation against the signed contract. Winter volleyball coach TBD.', active: true },
  { id: 'sc_laent',    name: 'La Entrada',           address: '', contactName: '', contactEmail: '', programType: ['Basketball'], notes: '', active: true },
  { id: 'sc_addison',  name: 'Addison',              address: '', contactName: '', contactEmail: '', programType: ['Soccer'], notes: '', active: true },
  { id: 'sc_pbs',      name: 'PBS',                  address: '', contactName: '', contactEmail: '', programType: ['Basketball'], notes: '', active: true },
  { id: 'sc_ponderosa',name: 'Ponderosa',            address: '', contactName: '', contactEmail: '', programType: ['Soccer'], notes: '', active: true },
  { id: 'sc_cds',      name: 'CDS',                  address: '333 Dolores St, San Francisco, CA 94110', contactName: '', contactEmail: '', programType: ['Basketball'], notes: '', active: true },
  { id: 'sc_brittan', name: 'Brittan Acres',       address: '', contactName: '', contactEmail: '', programType: ['Cheerleading'], notes: 'MUR (multi-use room)', active: true },
  { id: 'sc_beach', name: 'Beach Elementary', address: '', contactName: 'Reema Shah', contactEmail: '', programType: ['Soccer'], notes: 'Winter soccer Wed 1:45-3:00, grades 2-5, via Homeroom. LiveScan and TB required. Address not confirmed.', active: true },
  { id: 'sc_havens', name: 'Havens ASE', address: '', contactName: 'Nicole', contactEmail: '', programType: ['Volleyball'], notes: 'Winter volleyball Wed 2:00-3:00 via Homeroom, 12/2 to 2/10. Address not confirmed.', active: true },
  { id: 'sc_canyon', name: 'Canyon Heights Academy', address: '', contactName: '', contactEmail: '', programType: ['Soccer'], notes: 'Agreement not yet signed as of Dec 2.', active: true },
];

// ── Coaches ───────────────────────────────────────────────────────────────────

export const coaches: Coach[] = [
  { id: 'co_alex',    name: 'Alex',    email: '', phone: '', sports: ['Basketball', 'Soccer'], availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_andy',    name: 'Andy',    email: '', phone: '', sports: ['Basketball'],          availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_anthony', name: 'Anthony', email: '', phone: '', sports: ['Basketball'],          availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_kevin',   name: 'Kevin',   email: '', phone: '', sports: ['Soccer', 'Basketball'], availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_matteo',   name: 'Matteo', email: '', phone: '', sports: ['Soccer', 'Basketball'], availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_maylinn', name: 'Maylinn', email: '', phone: '', sports: ['Soccer'],              availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_lucy',    name: 'Lucy',    email: '', phone: '', sports: ['Volleyball'],          availability: '', payRate: 70, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_leyonni', name: 'Leyonni', email: '', phone: '', sports: ['Basketball'],          availability: '', payRate: 60, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_caleb', name: 'Caleb', email: '', phone: '', sports: ['Soccer'], availability: '', payRate: 60, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_nathan', name: 'Nathan', email: '', phone: '', sports: ['Volleyball'], availability: '', payRate: 60, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_bella', name: 'Bella', email: '', phone: '', sports: ['Volleyball'], availability: '', payRate: 60, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_alexb', name: 'Alex (Bentley)', email: '', phone: '', sports: ['Volleyball'], availability: '', payRate: 70, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_ashley',  name: 'Ashley',  email: '', phone: '', sports: ['Soccer'],              availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_bryce',   name: 'Bryce',   email: '', phone: '', sports: ['Basketball', 'Soccer'], availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_corey',   name: 'Corey',   email: '', phone: '', sports: ['Basketball'],          availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_devyn',   name: 'Devyn',   email: '', phone: '', sports: ['Soccer'],              availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_diego',   name: 'Diego',   email: '', phone: '', sports: ['Soccer'],              availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_genesis', name: 'Genesis', email: '', phone: '', sports: ['Basketball', 'Soccer'], availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_jessica', name: 'Jessica', email: '', phone: '', sports: ['Cheerleading'],        availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_emily', name: 'Emily',   email: '', phone: '', sports: ['Cheerleading'],        availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_justin',  name: 'Justin',  email: '', phone: '', sports: ['Basketball'],          availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_kawai',   name: 'Kawai',   email: '', phone: '', sports: ['Basketball'],          availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_peter',   name: 'Peter',   email: '', phone: '', sports: ['Soccer', 'Basketball'], availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_quentin', name: 'Quentin', email: '', phone: '', sports: ['Basketball'],          availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_quique',  name: 'Quique',  email: '', phone: '', sports: ['Soccer', 'Basketball'], availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_sierra',  name: 'Sierra',  email: '', phone: '', sports: ['Soccer'],              availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_vlado',   name: 'Vlado',   email: '', phone: '', sports: ['Basketball'],          availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_mouhamad',name: 'Mouhamad',email: '', phone: '', sports: ['Basketball'],          availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_mohamad',  name: 'Mohamed', email: '', phone: '', sports: ['Soccer'],              availability: '', payRate: 75, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_jamaal',  name: 'Jamaal', email: '', phone: '', sports: ['Soccer'], availability: '', payRate: 75, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_camryn',  name: 'Camryn', email: '', phone: '', sports: ['Soccer'], availability: '', payRate: 75, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_jd',  name: 'JD', email: '', phone: '', sports: ['Soccer'], availability: '', payRate: 75, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_noelle', name: 'Noelle', email: '', phone: '', sports: ['Volleyball'], availability: '', payRate: 60, active: true, inviteStatus: 'Not Invited', passwordSet: false },
  { id: 'co_emma',    name: 'Emma',    email: '', phone: '', sports: ['Basketball'],          availability: '', payRate: 20, active: true, inviteStatus: 'Not Invited', passwordSet: false },
];

function coachId(name: string): string | null {
  return coaches.find(c => c.name.toLowerCase() === name.toLowerCase())?.id ?? null;
}

// ── Shifts (Locked-In programs only) ─────────────────────────────────────────

const rawShifts: Shift[] = [
  // MONDAY
  ...expandShifts({ schoolId: 'sc_gissv',    coachId: coachId('Jessica'), sport: 'Cheerleading', dayOfWeek: 'Monday',    startDate: '2026-09-14', endDate: '2027-01-11', startTime: '3:35pm', endTime: '4:35pm', noClass: '10/12, 11/23, 12/21, 12/28', payRate: 45 }),
  ...expandShifts({ schoolId: 'sc_lakeside', coachId: coachId('Genesis'), sport: 'Soccer',     dayOfWeek: 'Monday',    startDate: '2026-09-14', endDate: '2026-12-14', startTime: '2:40pm', endTime: '3:40pm', noClass: '12/14, 10/12, 11/23, 12/7', payRate: 60 }),
  // One-off 12/7: Devyn covers Lakeside (Genesis out), to confirm per Javi Dec 6
  ...expandShifts({ schoolId: 'sc_lakeside', coachId: coachId('Devyn'),   sport: 'Soccer',     dayOfWeek: 'Monday',    startDate: '2026-12-07', endDate: '2026-12-07', startTime: '2:40pm', endTime: '3:40pm', noClass: '', payRate: 60, notes: 'To confirm (Genesis out).' }),
  ...expandShifts({ schoolId: 'sc_northstar',coachId: coachId('Bryce'),   sport: 'Multi-Sport',dayOfWeek: 'Monday',    startDate: '2026-08-24', endDate: '2026-11-02', startTime: '3:00pm', endTime: '4:00pm', noClass: '9/7, 9/28, 10/12',           payRate: 80 }),
  ...expandShifts({ schoolId: 'sc_whiteoaks',coachId: coachId('Quique'),  sport: 'Soccer',     dayOfWeek: 'Monday',    startDate: '2026-09-14', endDate: '2026-11-09', startTime: '2:40pm', endTime: '3:40pm', noClass: '10/12',                            payRate: 80 }),
  // White Oaks winter soccer (Mon), Quique. Classes: 8 per flyer; no-class dates not confirmed. 12/21, 12/28, 1/4, 1/18, 2/15 assumed, which gives exactly 8 Mondays
  ...expandShifts({ schoolId: 'sc_whiteoaks', coachId: coachId('Quique'), sport: 'Soccer', dayOfWeek: 'Monday', startDate: '2026-11-30', endDate: '2027-02-22', startTime: '2:40pm', endTime: '3:40pm', noClass: '12/14, 12/21, 12/28, 1/4, 1/18, 2/15', payRate: 80, notes: 'No class dates not confirmed (assumed, gives the 8 classes on the flyer). Pay is carried from fall, pending confirmation.' }),
  // Beach Elementary winter soccer (Wed), Caleb. 9 classes 12/2 to 2/10: 12/23 and 12/30 assumed off (gives 9)
  ...expandShifts({ schoolId: 'sc_beach', coachId: coachId('Caleb'), sport: 'Soccer', dayOfWeek: 'Wednesday', startDate: '2026-12-02', endDate: '2027-02-10', startTime: '1:45pm', endTime: '3:00pm', noClass: '12/16, 12/23, 12/30', payRate: 60, notes: 'New hire. No class dates not confirmed. Pay assumed, pending confirmation.' }),
  // Havens ASE winter volleyball (Wed), Nathan + Bella. 12/2 to 2/10, no class 12/23, 12/30
  ...expandShifts({ schoolId: 'sc_havens', coachId: coachId('Nathan'), sport: 'Volleyball', dayOfWeek: 'Wednesday', startDate: '2026-12-02', endDate: '2027-02-10', startTime: '2:00pm', endTime: '3:00pm', noClass: '12/23, 12/30', payRate: 60, notes: 'Pay assumed, pending confirmation.' }),
  ...expandShifts({ schoolId: 'sc_havens', coachId: coachId('Bella'), sport: 'Volleyball', dayOfWeek: 'Wednesday', startDate: '2026-12-02', endDate: '2026-12-02', startTime: '2:00pm', endTime: '3:00pm', noClass: '12/23, 12/30', payRate: 60, notes: 'New hire. Pay assumed, pending confirmation.' }),
  // Lucy replaces Bella at Havens from 12/9 per Javi Dec 6 (winter sheet also lists Nathan + Lucy). Pay assumed at Bella's rate
  ...expandShifts({ schoolId: 'sc_havens', coachId: coachId('Lucy'), sport: 'Volleyball', dayOfWeek: 'Wednesday', startDate: '2026-12-09', endDate: '2026-12-09', startTime: '2:00pm', endTime: '3:00pm', noClass: '12/23, 12/30', payRate: 60, notes: 'Pay assumed, pending confirmation. On campus by 1:45 PM.' }),
  // Justin through 10/19; Anthony replaces him from 10/26 on
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Justin'),  sport: 'Basketball', dayOfWeek: 'Monday',    startDate: '2026-09-14', endDate: '2026-10-19', startTime: '3:30pm', endTime: '4:30pm', noClass: '', payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Anthony'), sport: 'Basketball', dayOfWeek: 'Monday',    startDate: '2026-10-26', endDate: '2027-01-25', startTime: '3:30pm', endTime: '4:30pm', noClass: '11/2, 11/23, 12/21, 12/28, 1/4, 1/18', payRate: 75 }),
  // One-off: Anthony does a 2-hour block at YCIS on 11/2 (3:30-5:30)
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Anthony'), sport: 'Basketball', dayOfWeek: 'Monday',    startDate: '2026-11-02', endDate: '2026-11-02', startTime: '3:30pm', endTime: '5:30pm', noClass: '', payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: null,               sport: 'Basketball', dayOfWeek: 'Monday',    startDate: '2026-09-14', endDate: '2026-11-16', startTime: '3:30pm', endTime: '4:30pm', noClass: '10/19, 11/23, 12/21, 12/28, 1/4, 1/18', payRate: 60 }),
  // One-off: Anthony covers the open YCIS Monday slot on 10/19
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Anthony'), sport: 'Basketball', dayOfWeek: 'Monday',    startDate: '2026-10-19', endDate: '2026-10-19', startTime: '3:30pm', endTime: '4:30pm', noClass: '', payRate: 60 }),

  // TUESDAY
  ...expandShifts({ schoolId: 'sc_laslom',   coachId: coachId('Corey'),   sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-09-01', endDate: '2026-11-24', startTime: '2:25pm', endTime: '3:25pm', noClass: '11/10, 11/24',  payRate: 100 }),
  ...expandShifts({ schoolId: 'sc_laslom',   coachId: coachId('Corey'),   sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-09-01', endDate: '2026-11-24', startTime: '3:30pm', endTime: '4:30pm', noClass: '11/10, 11/24',  payRate: 100 }),
  // Quentin through 10/27; Kevin takes over from 11/3 on
  ...expandShifts({ schoolId: 'sc_bowman',   coachId: coachId('Quentin'), sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-09-29', endDate: '2026-10-27', startTime: '4:00pm', endTime: '5:00pm', noClass: '',               payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_bowman',   coachId: coachId('Kevin'),   sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-11-03', endDate: '2026-11-24', startTime: '4:00pm', endTime: '5:00pm', noClass: '',               payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_bowman',   coachId: coachId('Bryce')  , sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-09-29', endDate: '2026-11-24', startTime: '4:00pm', endTime: '5:00pm', noClass: '',               payRate: 80 }),
  // One-off 12/1: Sierra and Peter cover Bowman (replacing Kevin and Bryce) per Javi. Pay assumed $75, pending confirmation
  ...expandShifts({ schoolId: 'sc_bowman',   coachId: coachId('Sierra'),  sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-12-01', endDate: '2026-12-01', startTime: '4:00pm', endTime: '5:00pm', noClass: '', payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_bowman',   coachId: coachId('Peter'),   sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-12-01', endDate: '2026-12-01', startTime: '4:00pm', endTime: '5:00pm', noClass: '', payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_synapse',  coachId: coachId('Quique'),  sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-09-15', endDate: '2026-11-03', startTime: '3:45pm', endTime: '4:45pm', noClass: '10/13',               payRate: 60 }),
  // Synapse T2 basketball (Tue), Quique. Class dates per Synapse T2 terms: 12/1, 12/8, 12/15, 1/12, 1/19, 1/26, 2/2, 2/9
  ...expandShifts({ schoolId: 'sc_synapse', coachId: coachId('Anthony'), sport: 'Basketball', dayOfWeek: 'Tuesday', startDate: '2026-12-01', endDate: '2027-02-09', startTime: '3:45pm', endTime: '4:45pm', noClass: '12/22, 12/29, 1/5', payRate: 60, notes: 'Pay is carried from fall, pending confirmation.' }),
  ...expandShifts({ schoolId: 'sc_gabmis',   coachId: coachId('Sierra'),  sport: 'Soccer',     dayOfWeek: 'Tuesday',   startDate: '2026-09-15', endDate: '2026-11-03', startTime: '2:40pm', endTime: '3:40pm', noClass: '',              payRate: 75 }),
  // Gabriela Mistral winter basketball (Wed), Kevin ONLY 11/18, rest of season needs a coach (Facilitron dates 11/18, 12/2, 12/9, 12/16, 1/6, 1/13, 1/20, 1/27); pay assumed, pending confirmation
  ...expandShifts({ schoolId: 'sc_gabmis',   coachId: coachId('Kevin'),   sport: 'Basketball', dayOfWeek: 'Wednesday', startDate: '2026-11-18', endDate: '2026-11-18', startTime: '2:40pm', endTime: '3:40pm', noClass: '', payRate: 75, notes: 'Pay assumed, pending confirmation. Front desk: say here for Stanford Basketball. Meet at the blacktop; if raining use a covered area.' }),
  // GM winter basketball Wed: Anthony from 12/2 (Javi). Pay and time carried from Kevin's 11/18 shift
  ...expandShifts({ schoolId: 'sc_gabmis',   coachId: coachId('Anthony'), sport: 'Basketball', dayOfWeek: 'Wednesday', startDate: '2026-12-02', endDate: '2027-01-27', startTime: '2:40pm', endTime: '3:40pm', noClass: '12/23, 12/30', payRate: 75, notes: 'Anthony covers GM Wed from 12/2 per Javi. Front desk: say here for Stanford Basketball. Meet coach at the blacktop; if raining, covered area.' }),
  // Winter 2027 programs with no coach yet (from Winter 2027 programs SPS sheet, checked Dec 2). Pay is a placeholder.
  ...expandShifts({ schoolId: 'sc_canyon', coachId: null, sport: 'Soccer', dayOfWeek: 'Friday', startDate: '2026-12-04', endDate: '2027-02-26', startTime: '3:30pm', endTime: '4:30pm', noClass: '12/11, 12/18, 12/25, 1/1, 2/12', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH. Agreement unsigned, details TBD.' }),
  ...expandShifts({ schoolId: 'sc_northstar', coachId: null, sport: 'Multi-Sport', dayOfWeek: 'Monday', startDate: '2026-12-07', endDate: '2027-02-22', startTime: '3:15pm', endTime: '4:15pm', noClass: '12/7, 12/21, 12/28, 1/4, 1/18, 2/15', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH. Flag football.' }),
  // North Star Run Club / Track & Field, Tue 12/1-2/23 (stanfordparksports.com/programs; not on the winter sheet). Bryce on 12/8 per Javi Dec 6; rest needs a coach
  ...expandShifts({ schoolId: 'sc_northstar', coachId: coachId('Bryce'), sport: 'Multi-Sport', dayOfWeek: 'Tuesday', startDate: '2026-12-08', endDate: '2026-12-08', startTime: '3:10pm', endTime: '4:10pm', noClass: '', payRate: 80, notes: 'Run club / track and field.' }),
  ...expandShifts({ schoolId: 'sc_northstar', coachId: null, sport: 'Multi-Sport', dayOfWeek: 'Tuesday', startDate: '2026-12-15', endDate: '2027-02-23', startTime: '3:10pm', endTime: '4:10pm', noClass: '12/22, 12/29, 2/16', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH. Run club / track and field.' }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Matteo'), sport: 'Basketball', dayOfWeek: 'Thursday', startDate: '2026-12-10', endDate: '2027-03-04', startTime: '3:40pm', endTime: '4:40pm', noClass: '12/24, 12/31, 2/18', payRate: 70, notes: 'Matteo per Javi Dec 6. First class 12/10. Pay assumed at his one-off rate.' }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Matteo'), sport: 'Basketball', dayOfWeek: 'Thursday', startDate: '2026-12-10', endDate: '2027-03-04', startTime: '4:40pm', endTime: '5:40pm', noClass: '12/24, 12/31, 2/18', payRate: 70, notes: 'Matteo per Javi Dec 6. First class 12/10. Pay assumed at his one-off rate.' }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Mohamed'), sport: 'Soccer', dayOfWeek: 'Friday', startDate: '2026-12-11', endDate: '2027-03-05', startTime: '3:40pm', endTime: '4:40pm', noClass: '12/18, 12/25, 1/1, 1/15, 2/12, 2/19', payRate: 75, notes: 'Mohamed (new, different from Mouhamad) per Javi Dec 6. First class 12/11. Pay assumed, pending confirmation.' }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Mohamed'), sport: 'Soccer', dayOfWeek: 'Friday', startDate: '2026-12-11', endDate: '2027-03-05', startTime: '4:40pm', endTime: '5:40pm', noClass: '12/18, 12/25, 1/1, 1/15, 2/12, 2/19', payRate: 75, notes: 'Mohamed (new, different from Mouhamad) per Javi Dec 6. First class 12/11. Pay assumed, pending confirmation.' }),
  ...expandShifts({ schoolId: 'sc_svis_c', coachId: null, sport: 'Basketball', dayOfWeek: 'Tuesday', startDate: '2027-01-05', endDate: '2027-03-16', startTime: '3:15pm', endTime: '4:00pm', noClass: '2/16', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH.' }),
  ...expandShifts({ schoolId: 'sc_svis_c', coachId: null, sport: 'Basketball', dayOfWeek: 'Thursday', startDate: '2027-01-07', endDate: '2027-03-18', startTime: '3:15pm', endTime: '4:00pm', noClass: '2/18', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH.' }),
  ...expandShifts({ schoolId: 'sc_svis_co', coachId: null, sport: 'Volleyball', dayOfWeek: 'Thursday', startDate: '2027-01-07', endDate: '2027-03-18', startTime: '3:45pm', endTime: '4:45pm', noClass: '2/18', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH.' }),
  ...expandShifts({ schoolId: 'sc_svis_co', coachId: null, sport: 'Volleyball', dayOfWeek: 'Thursday', startDate: '2027-01-07', endDate: '2027-03-18', startTime: '4:45pm', endTime: '5:45pm', noClass: '2/18', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH.' }),
  ...expandShifts({ schoolId: 'sc_oakknoll', coachId: null, sport: 'Cheerleading', dayOfWeek: 'Monday', startDate: '2027-01-11', endDate: '2027-04-05', startTime: '3:00pm', endTime: '4:00pm', noClass: '1/18, 2/15', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH. Sheet lists 2026 dates; assumed 2027.' }),
  ...expandShifts({ schoolId: 'sc_oakknoll', coachId: null, sport: 'Basketball', dayOfWeek: 'Wednesday', startDate: '2027-01-06', endDate: '2027-04-07', startTime: '3:00pm', endTime: '4:00pm', noClass: '2/17', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH.' }),
  ...expandShifts({ schoolId: 'sc_laslom', coachId: null, sport: 'Basketball', dayOfWeek: 'Tuesday', startDate: '2027-01-19', endDate: '2027-05-18', startTime: '2:25pm', endTime: '3:25pm', noClass: '2/16, 3/16, 4/13', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH.' }),
  ...expandShifts({ schoolId: 'sc_laslom', coachId: null, sport: 'Basketball', dayOfWeek: 'Tuesday', startDate: '2027-01-19', endDate: '2027-05-18', startTime: '3:30pm', endTime: '4:30pm', noClass: '2/16, 3/16, 4/13', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH.' }),
  ...expandShifts({ schoolId: 'sc_laslom', coachId: null, sport: 'Cheerleading', dayOfWeek: 'Thursday', startDate: '2027-01-21', endDate: '2027-05-20', startTime: '2:25pm', endTime: '3:25pm', noClass: '2/18, 3/18, 4/15', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH.' }),
  ...expandShifts({ schoolId: 'sc_laent', coachId: null, sport: 'Basketball', dayOfWeek: 'Wednesday', startDate: '2027-01-20', endDate: '2027-05-19', startTime: '2:30pm', endTime: '3:30pm', noClass: '2/17, 3/17, 4/14', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH.' }),
  ...expandShifts({ schoolId: 'sc_laent', coachId: null, sport: 'Basketball', dayOfWeek: 'Wednesday', startDate: '2027-01-20', endDate: '2027-05-19', startTime: '2:55pm', endTime: '3:55pm', noClass: '2/17, 3/17, 4/14', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH.' }),
  ...expandShifts({ schoolId: 'sc_laent', coachId: null, sport: 'Cheerleading', dayOfWeek: 'Friday', startDate: '2027-01-22', endDate: '2027-05-21', startTime: '3:20pm', endTime: '4:20pm', noClass: '2/19, 3/19, 4/16', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH.' }),
  ...expandShifts({ schoolId: 'sc_sanmig', coachId: null, sport: 'Multi-Sport', dayOfWeek: 'Tuesday', startDate: '2027-01-12', endDate: '2027-03-16', startTime: '2:20pm', endTime: '3:20pm', noClass: '1/19, 2/16', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH. Run club. TLD days are 12:35-1:35pm.' }),
  ...expandShifts({ schoolId: 'sc_svis_c',   coachId: coachId('Alex'),    sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-09-15', endDate: '2026-11-24', startTime: '3:00pm', endTime: '4:00pm', noClass: '10/13, 11/24',  payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_svis_c',   coachId: coachId('Vlado'),   sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-09-15', endDate: '2026-11-24', startTime: '3:00pm', endTime: '4:00pm', noClass: '10/13, 11/17, 11/24',  payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_sanmig',   coachId: coachId('Bryce'),   sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-09-22', endDate: '2026-11-17', startTime: '2:20pm', endTime: '3:20pm', noClass: '10/6, 10/20, 11/3', payRate: 80 }),
  ...expandShifts({ schoolId: 'sc_sanmig',   coachId: coachId('Devyn'),    sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-09-22', endDate: '2026-11-17', startTime: '2:20pm', endTime: '3:20pm', noClass: '10/6, 10/20, 11/3', payRate: 60 }),
  // San Miguel early release (TLD) 10/20 + 11/3: 12:35-1:35pm
  ...expandShifts({ schoolId: 'sc_sanmig',   coachId: coachId('Bryce'),   sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-10-20', endDate: '2026-11-03', startTime: '12:35pm', endTime: '1:35pm', noClass: '10/27', payRate: 80 }),
  ...expandShifts({ schoolId: 'sc_sanmig',   coachId: coachId('Devyn'),    sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-10-20', endDate: '2026-11-03', startTime: '12:35pm', endTime: '1:35pm', noClass: '10/27', payRate: 60 }),

  // WEDNESDAY
  // Anthony does La Scuola back-to-back
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Anthony'), sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-09-09', endDate: '2026-11-11', startTime: '3:40pm', endTime: '4:40pm', noClass: '10/15, 10/29',                    payRate: 70 }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Matteo'),   sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-11-12', endDate: '2026-11-12', startTime: '3:40pm', endTime: '4:40pm', noClass: '', payRate: 70 }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Kevin'),  sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-10-29', endDate: '2026-10-29', startTime: '3:40pm', endTime: '4:40pm', noClass: '', payRate: 70 }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Anthony'), sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-09-09', endDate: '2026-11-11', startTime: '4:40pm', endTime: '5:40pm', noClass: '10/15, 10/29',                    payRate: 70 }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Matteo'),   sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-11-12', endDate: '2026-11-12', startTime: '4:40pm', endTime: '5:40pm', noClass: '', payRate: 70 }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Kevin'),  sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-10-29', endDate: '2026-10-29', startTime: '4:40pm', endTime: '5:40pm', noClass: '', payRate: 70 }),
  ...expandShifts({ schoolId: 'sc_bhcs',     coachId: coachId('Andy'),    sport: 'Tennis',     dayOfWeek: 'Wednesday', startDate: '2026-09-02', endDate: '2026-11-11', startTime: '1:30pm', endTime: '2:30pm', noClass: '10/7, 11/11, 11/25, 11/4',      payRate: 100 }),
  ...expandShifts({ schoolId: 'sc_bhcs',     coachId: coachId('Justin'),  sport: 'Tennis',     dayOfWeek: 'Wednesday', startDate: '2026-09-02', endDate: '2026-12-09', startTime: '1:30pm', endTime: '2:30pm', noClass: '10/7, 11/11, 11/25, 11/4',      payRate: 60 }),
  ...expandShifts({ schoolId: 'sc_bhcs',     coachId: coachId('Kevin'),   sport: 'Tennis',     dayOfWeek: 'Wednesday', startDate: '2026-11-18', endDate: '2026-12-09', startTime: '1:30pm', endTime: '2:30pm', noClass: '11/25', payRate: 60 }),
  // One-off 11/4: Anthony (assistant) + Quique cover BHCS tennis; Andy/Justin out
  ...expandShifts({ schoolId: 'sc_bhcs',     coachId: coachId('Anthony'), sport: 'Tennis',     dayOfWeek: 'Wednesday', startDate: '2026-11-04', endDate: '2026-11-04', startTime: '1:30pm', endTime: '2:30pm', noClass: '', payRate: 65 }),
  ...expandShifts({ schoolId: 'sc_bhcs',     coachId: coachId('Quique'),  sport: 'Tennis',     dayOfWeek: 'Wednesday', startDate: '2026-11-04', endDate: '2026-11-04', startTime: '1:30pm', endTime: '2:30pm', noClass: '', payRate: 100 }),
  ...expandShifts({ schoolId: 'sc_oakknoll', coachId: coachId('Vlado'),   sport: 'Basketball', dayOfWeek: 'Wednesday', startDate: '2026-09-09', endDate: '2026-11-25', startTime: '3:00pm', endTime: '4:00pm', noClass: '10/14, 11/11, 11/18, 11/25',     payRate: 75 }),
  // Vlado is out: his remaining Oak Knoll Wed (12/2, 12/9, 12/16) need coverage (no SVIS until January)
  ...expandShifts({ schoolId: 'sc_oakknoll', coachId: null, sport: 'Basketball', dayOfWeek: 'Wednesday', startDate: '2026-12-02', endDate: '2026-12-09', startTime: '3:00pm', endTime: '4:00pm', noClass: '', payRate: 75, status: 'Needs Coverage', notes: 'NEEDS A COACH (Vlado out).' }),
  ...expandShifts({ schoolId: 'sc_svis_c',   coachId: coachId('Anthony'), sport: 'Basketball', dayOfWeek: 'Tuesday',   startDate: '2026-11-17', endDate: '2026-11-17', startTime: '3:00pm', endTime: '4:00pm', noClass: '', payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_oakknoll', coachId: coachId('Anthony'), sport: 'Basketball', dayOfWeek: 'Wednesday', startDate: '2026-11-18', endDate: '2026-11-18', startTime: '3:00pm', endTime: '4:00pm', noClass: '', payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Ashley'),  sport: 'Soccer',     dayOfWeek: 'Wednesday', startDate: '2026-09-09', endDate: '2026-11-11', startTime: '3:30pm', endTime: '4:30pm', noClass: '9/30, 11/25, 12/23, 12/30, 11/4', payRate: 60 }),
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Maylinn'), sport: 'Soccer',     dayOfWeek: 'Wednesday', startDate: '2026-11-18', endDate: '2027-01-27', startTime: '3:30pm', endTime: '4:30pm', noClass: '12/16, 11/25, 12/23, 12/30', payRate: 60 }),
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Peter'),   sport: 'Soccer',     dayOfWeek: 'Wednesday', startDate: '2026-09-09', endDate: '2027-01-27', startTime: '3:30pm', endTime: '4:30pm', noClass: '12/16, 9/30, 11/25, 12/23, 12/30, 11/4', payRate: 80 }),
  // One-off 11/4: Anthony + Quique cover YCIS soccer; Ashley/Peter out
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Anthony'), sport: 'Soccer',     dayOfWeek: 'Wednesday', startDate: '2026-11-04', endDate: '2026-11-04', startTime: '3:30pm', endTime: '4:30pm', noClass: '', payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Quique'),  sport: 'Soccer',     dayOfWeek: 'Wednesday', startDate: '2026-11-04', endDate: '2026-11-04', startTime: '3:30pm', endTime: '4:30pm', noClass: '', payRate: 80 }),
  ...expandShifts({ schoolId: 'sc_bentley',  coachId: coachId('Corey'),   sport: 'Multi-Sport',dayOfWeek: 'Wednesday', startDate: '2026-09-02', endDate: '2026-11-18', startTime: '3:30pm', endTime: '4:30pm', noClass: '',                          payRate: 100 }),
  // Bentley winter (Tuesdays, back to back). 10 dates per Javi, PENDING confirmation against the signed contract:
  // 12/1, 12/8, 1/5, 1/12, 1/19, 1/26, 2/2, 2/9, 2/23, 3/2. No class 12/15, 12/22, 12/29, 2/16.
  ...expandShifts({ schoolId: 'sc_bentley',  coachId: coachId('Emily'),   sport: 'Cheerleading', dayOfWeek: 'Tuesday',   startDate: '2026-12-01', endDate: '2027-03-02', startTime: '3:15pm', endTime: '4:15pm', noClass: '12/15, 12/22, 12/29, 2/16', payRate: 65, notes: 'Dates pending confirmation (not yet checked against the signed contract). Blacktop; indoor backup in the tent or gym.' }),
  ...expandShifts({ schoolId: 'sc_bentley',  coachId: coachId('Lucy'),    sport: 'Volleyball',   dayOfWeek: 'Tuesday',   startDate: '2026-12-01', endDate: '2027-03-02', startTime: '4:15pm', endTime: '5:15pm', noClass: '12/15, 12/22, 12/29, 2/16', payRate: 70, notes: 'Coach Lucy hired Nov 16 ($70 per class per Javi). Dates pending confirmation (not yet checked against the signed contract). Blacktop; indoor backup in the tent or gym.' }),
  // Alex (new hire, Alex SPS contact; different from the original Alex) coaches Bentley volleyball with Lucy, per Javi Nov 25. Pay assumed at Lucy's $70, pending confirmation; LiveScan pending
  ...expandShifts({ schoolId: 'sc_bentley',  coachId: coachId('Alex (Bentley)'), sport: 'Volleyball',   dayOfWeek: 'Tuesday',   startDate: '2026-12-01', endDate: '2027-03-02', startTime: '4:15pm', endTime: '5:15pm', noClass: '12/15, 12/22, 12/29, 2/16', payRate: 70, notes: 'Coaches with Lucy. Pay assumed, pending confirmation. LiveScan pending. Dates pending confirmation (not yet checked against the signed contract). Blacktop; indoor backup in the tent or gym.' }),
  // Peter through 10/21; Quique takes over from 10/28 on
  ...expandShifts({ schoolId: 'sc_addison',  coachId: coachId('Peter'),   sport: 'Soccer',     dayOfWeek: 'Wednesday', startDate: '2026-09-09', endDate: '2026-10-21', startTime: '1:30pm', endTime: '2:30pm', noClass: '',                          payRate: 80 }),
  ...expandShifts({ schoolId: 'sc_addison',  coachId: coachId('Quique'),  sport: 'Soccer',     dayOfWeek: 'Wednesday', startDate: '2026-10-28', endDate: '2026-12-02', startTime: '1:30pm', endTime: '2:30pm', noClass: '11/25',                     payRate: 80 }),
  // Last fall class 12/9: Peter covers Addison per Javi Dec 6
  ...expandShifts({ schoolId: 'sc_addison',  coachId: coachId('Peter'),   sport: 'Soccer',     dayOfWeek: 'Wednesday', startDate: '2026-12-09', endDate: '2026-12-09', startTime: '1:30pm', endTime: '2:30pm', noClass: '', payRate: 80 }),
  ...expandShifts({ schoolId: 'sc_laent',    coachId: coachId('Bryce'),   sport: 'Basketball', dayOfWeek: 'Wednesday', startDate: '2026-09-02', endDate: '2026-12-02', startTime: '2:30pm', endTime: '3:30pm', noClass: '11/11, 11/25',              payRate: 80 }),
  ...expandShifts({ schoolId: 'sc_laent',    coachId: coachId('Bryce'),   sport: 'Basketball', dayOfWeek: 'Wednesday', startDate: '2026-09-02', endDate: '2026-12-02', startTime: '2:55pm', endTime: '3:55pm', noClass: '11/11, 11/25',              payRate: 80 }),
  ...expandShifts({ schoolId: 'sc_laent',    coachId: coachId('Quique'),  sport: 'Basketball', dayOfWeek: 'Wednesday', startDate: '2026-09-02', endDate: '2026-12-02', startTime: '2:55pm', endTime: '3:55pm', noClass: '11/11, 11/25',              payRate: 60 }),

  // THURSDAY
  ...expandShifts({ schoolId: 'sc_laslom',   coachId: coachId('Jessica'), sport: 'Cheerleading', dayOfWeek: 'Thursday',  startDate: '2026-09-03', endDate: '2026-12-03', startTime: '3:30pm', endTime: '4:30pm', noClass: '11/12, 11/26', payRate: 45 }),
  ...expandShifts({ schoolId: 'sc_pbs',      coachId: coachId('Corey'),   sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-09-03', endDate: '2026-11-19', startTime: '3:30pm', endTime: '4:30pm', noClass: '',              payRate: 100 }),
  // PBS make-up class
  ...expandShifts({ schoolId: 'sc_pbs',      coachId: coachId('Corey'),   sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-12-03', endDate: '2026-12-03', startTime: '3:30pm', endTime: '4:30pm', noClass: '',              payRate: 100 }),
  ...expandShifts({ schoolId: 'sc_cds',      coachId: coachId('Mouhamad'),sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-09-17', endDate: '2026-12-10', startTime: '4:00pm', endTime: '5:00pm', noClass: '11/12, 11/26', payRate: 70 }),
  ...expandShifts({ schoolId: 'sc_cds',      coachId: coachId('Emma'),    sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-09-17', endDate: '2026-12-10', startTime: '4:00pm', endTime: '5:00pm', noClass: '11/12, 11/26, 12/10', payRate: 60 }),
  // Leyonni (new hire) shadows Emma on 11/19; pay assumed, pending confirmation
  ...expandShifts({ schoolId: 'sc_cds',      coachId: coachId('Leyonni'), sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-11-19', endDate: '2026-11-19', startTime: '4:00pm', endTime: '5:00pm', noClass: '', payRate: 60, notes: 'New hire, goes with Emma who hands over materials. Pay assumed, pending confirmation.' }),
  // Last class 12/10: Leyonni + Mouhamad per Javi Dec 6 (Emma out)
  ...expandShifts({ schoolId: 'sc_cds',      coachId: coachId('Leyonni'), sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-12-10', endDate: '2026-12-10', startTime: '4:00pm', endTime: '5:00pm', noClass: '', payRate: 60, notes: 'Last class. Pay assumed, pending confirmation.' }),
  ...expandShifts({ schoolId: 'sc_whiteoaks',coachId: coachId('Bryce'),   sport: 'Basketball', dayOfWeek: 'Thursday',  startDate: '2026-09-10', endDate: '2026-10-29', startTime: '2:40pm', endTime: '3:40pm', noClass: '',              payRate: 80 }),
  // White Oaks winter basketball (Thu), Bryce. No class dates TBD: 12/24 and 12/31 assumed (winter break)
  ...expandShifts({ schoolId: 'sc_whiteoaks', coachId: coachId('Bryce'), sport: 'Basketball', dayOfWeek: 'Thursday', startDate: '2026-12-03', endDate: '2027-01-21', startTime: '2:40pm', endTime: '3:40pm', noClass: '12/24, 12/31', payRate: 80, notes: 'No class dates not confirmed (12/24, 12/31 assumed). Pay is carried from fall, pending confirmation.' }),
  // YCIS Thu Tennis — Alex (head) + Quique + Devyn
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Alex'),    sport: 'Tennis',     dayOfWeek: 'Thursday',  startDate: '2026-09-10', endDate: '2027-01-28', startTime: '3:30pm', endTime: '4:30pm', noClass: '12/17, 10/1, 10/15, 11/19, 11/26, 12/24, 12/31', payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Quique'),  sport: 'Tennis',     dayOfWeek: 'Thursday',  startDate: '2026-09-10', endDate: '2027-01-28', startTime: '3:30pm', endTime: '4:30pm', noClass: '12/17, 10/1, 10/15, 11/19, 11/26, 12/24, 12/31', payRate: 60 }),
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Devyn'),   sport: 'Tennis',     dayOfWeek: 'Thursday',  startDate: '2026-09-10', endDate: '2027-01-28', startTime: '3:30pm', endTime: '4:30pm', noClass: '12/17, 10/1, 10/15, 11/19, 11/26, 12/24, 12/31', payRate: 60 }),
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Justin'),  sport: 'Tennis',     dayOfWeek: 'Thursday',  startDate: '2026-11-19', endDate: '2026-11-19', startTime: '3:30pm', endTime: '4:30pm', noClass: '', payRate: 60 }),
  ...expandShifts({ schoolId: 'sc_ycis',     coachId: coachId('Kevin'),   sport: 'Tennis',     dayOfWeek: 'Thursday',  startDate: '2026-11-19', endDate: '2026-11-19', startTime: '3:30pm', endTime: '4:30pm', noClass: '', payRate: 60 }),
  // Week of 12/14 changes per Javi Dec 13
  ...expandShifts({ schoolId: 'sc_whiteoaks', coachId: coachId('Jamaal'), sport: 'Soccer', dayOfWeek: 'Monday', startDate: '2026-12-14', endDate: '2026-12-14', startTime: '2:40pm', endTime: '3:40pm', noClass: '', payRate: 75, notes: 'Materials at his door for Camryn to pick up after.' }),
  ...expandShifts({ schoolId: 'sc_lakeside', coachId: coachId('Camryn'), sport: 'Soccer', dayOfWeek: 'Monday', startDate: '2026-12-14', endDate: '2026-12-14', startTime: '2:40pm', endTime: '3:40pm', noClass: '', payRate: 95, notes: 'Last class. Picks up materials from Jamaal after White Oaks.' }),
  ...expandShifts({ schoolId: 'sc_beach', coachId: coachId('Mohamed'), sport: 'Soccer', dayOfWeek: 'Wednesday', startDate: '2026-12-16', endDate: '2026-12-16', startTime: '1:45pm', endTime: '3:00pm', noClass: '', payRate: 60, notes: 'First week at Beach. Balls being sent to his place. Pay assumed at Caleb rate.' }),
  ...expandShifts({ schoolId: 'sc_havens', coachId: coachId('Bella'), sport: 'Volleyball', dayOfWeek: 'Wednesday', startDate: '2026-12-16', endDate: '2027-02-10', startTime: '2:00pm', endTime: '3:00pm', noClass: '12/16, 12/23, 12/30', payRate: 60, notes: 'Pay assumed, pending confirmation. On campus by 1:45 PM.' }),
  // Bella out 12/16 only; Noelle covers (no iMessage) per Javi Dec 13. Pay assumed
  ...expandShifts({ schoolId: 'sc_havens', coachId: coachId('Noelle'), sport: 'Volleyball', dayOfWeek: 'Wednesday', startDate: '2026-12-16', endDate: '2026-12-16', startTime: '2:00pm', endTime: '3:00pm', noClass: '', payRate: 60, notes: 'No iMessage. On campus by 1:45 PM. Pay assumed.' }),
  ...expandShifts({ schoolId: 'sc_oakknoll', coachId: coachId('Bryce'), sport: 'Basketball', dayOfWeek: 'Wednesday', startDate: '2026-12-16', endDate: '2026-12-16', startTime: '3:00pm', endTime: '4:00pm', noClass: '', payRate: 75, notes: 'Pay assumed at the slot rate.' }),
  ...expandShifts({ schoolId: 'sc_ycis', coachId: coachId('Camryn'), sport: 'Soccer', dayOfWeek: 'Wednesday', startDate: '2026-12-16', endDate: '2026-12-16', startTime: '3:30pm', endTime: '4:30pm', noClass: '', payRate: 95, notes: 'Pay assumed at his Lakeside rate.' }),
  ...expandShifts({ schoolId: 'sc_ycis', coachId: coachId('JD'), sport: 'Soccer', dayOfWeek: 'Wednesday', startDate: '2026-12-16', endDate: '2026-12-16', startTime: '3:30pm', endTime: '4:30pm', noClass: '', payRate: 80, notes: 'No direct number: on a group chat with Petr and another coach. Pay assumed.' }),
  ...expandShifts({ schoolId: 'sc_ycis', coachId: coachId('Justin'), sport: 'Tennis', dayOfWeek: 'Thursday', startDate: '2026-12-17', endDate: '2026-12-17', startTime: '3:30pm', endTime: '4:30pm', noClass: '', payRate: 60, notes: '' }),
  ...expandShifts({ schoolId: 'sc_ycis', coachId: coachId('Kevin'), sport: 'Tennis', dayOfWeek: 'Thursday', startDate: '2026-12-17', endDate: '2026-12-17', startTime: '3:30pm', endTime: '4:30pm', noClass: '', payRate: 60, notes: '' }),

  // FRIDAY
  ...expandShifts({ schoolId: 'sc_bhcs',     coachId: coachId('Alex'),    sport: 'Basketball', dayOfWeek: 'Friday',    startDate: '2026-08-28', endDate: '2026-12-11', startTime: '5:15pm', endTime: '6:15pm', noClass: '9/11, 10/2, 10/9, 10/30, 11/20, 11/27', payRate: 75 }),
  ...expandShifts({ schoolId: 'sc_bhcs',     coachId: coachId('Quique'),  sport: 'Basketball', dayOfWeek: 'Friday',    startDate: '2026-08-28', endDate: '2026-12-11', startTime: '5:15pm', endTime: '6:15pm', noClass: '9/11, 10/2, 10/9, 10/30, 11/27', payRate: 50 }),
  // Alex out from 11/19; Anthony covers BHCS Fri basketball 11/20 (pay assumed at Alex's $75, pending confirmation)
  ...expandShifts({ schoolId: 'sc_bhcs',     coachId: coachId('Anthony'), sport: 'Basketball', dayOfWeek: 'Friday',    startDate: '2026-11-20', endDate: '2026-11-20', startTime: '5:15pm', endTime: '6:15pm', noClass: '', payRate: 75, notes: 'Covers for Alex. Pay assumed, pending confirmation.' }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Peter'),   sport: 'Soccer',     dayOfWeek: 'Friday',    startDate: '2026-09-11', endDate: '2026-10-02', startTime: '3:40pm', endTime: '4:40pm', noClass: '10/9, 10/16',              payRate: 80 }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Anthony'),   sport: 'Soccer',     dayOfWeek: 'Friday',    startDate: '2026-10-09', endDate: '2026-11-13', startTime: '3:40pm', endTime: '4:40pm', noClass: '10/9, 10/16, 10/30',              payRate: 70 }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Kevin'),    sport: 'Soccer',     dayOfWeek: 'Friday',    startDate: '2026-10-30', endDate: '2026-10-30', startTime: '3:40pm', endTime: '4:40pm', noClass: '', payRate: 70 }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Peter'),   sport: 'Soccer',     dayOfWeek: 'Friday',    startDate: '2026-09-11', endDate: '2026-10-02', startTime: '4:40pm', endTime: '5:40pm', noClass: '10/9, 10/16',              payRate: 80 }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Anthony'),   sport: 'Soccer',     dayOfWeek: 'Friday',    startDate: '2026-10-09', endDate: '2026-11-13', startTime: '4:40pm', endTime: '5:40pm', noClass: '10/9, 10/16, 10/30',              payRate: 70 }),
  ...expandShifts({ schoolId: 'sc_lascuola', coachId: coachId('Kevin'),    sport: 'Soccer',     dayOfWeek: 'Friday',    startDate: '2026-10-30', endDate: '2026-10-30', startTime: '4:40pm', endTime: '5:40pm', noClass: '', payRate: 70 }),
  ...expandShifts({ schoolId: 'sc_svis_co',  coachId: coachId('Bryce'),   sport: 'Basketball', dayOfWeek: 'Friday',    startDate: '2026-09-18', endDate: '2026-11-20', startTime: '3:00pm', endTime: '4:00pm', noClass: '10/16',                    payRate: 80 }),
  ...expandShifts({ schoolId: 'sc_synapse',  coachId: coachId('Jessica'), sport: 'Cheerleading', dayOfWeek: 'Friday',    startDate: '2026-09-18', endDate: '2026-11-06', startTime: '2:45pm', endTime: '3:45pm', noClass: '10/9',                     payRate: 45 }),
  // Synapse T2 cheer (Fri), Jessica. Class dates per Synapse T2 terms: 12/4, 1/8, 1/22, 1/29, 2/5, 2/12
  ...expandShifts({ schoolId: 'sc_synapse', coachId: coachId('Jessica'), sport: 'Cheerleading', dayOfWeek: 'Friday', startDate: '2026-12-04', endDate: '2027-02-12', startTime: '2:45pm', endTime: '3:45pm', noClass: '12/11, 12/18, 12/25, 1/1, 1/15', payRate: 45, notes: 'Pay is carried from fall, pending confirmation.' }),
  // Brittan Acres cheer (winter): Fridays 2:35-3:35, starts 11/13. No-class dates and the makeup Friday are not set yet.
  ...expandShifts({ schoolId: 'sc_brittan',  coachId: coachId('Emily'),   sport: 'Cheerleading', dayOfWeek: 'Friday',    startDate: '2026-11-13', endDate: '2027-01-29', startTime: '2:35pm', endTime: '3:35pm', noClass: '11/27, 12/18, 12/24, 12/31', payRate: 45 }),
];

export const shifts: Shift[] = rawShifts;
export const availabilities = [];

// ── No-class dates per school (for display in schedule) ───────────────────────

export interface NoClassDate {
  date: string;   // ISO YYYY-MM-DD
  schoolId: string;
}

export const noClassDates: NoClassDate[] = [
  // GISSV – Mon Cheer
  ...parseNoDates('10/12, 11/23, 12/21, 12/28').map(date => ({ date, schoolId: 'sc_gissv' })),
  // Lakeside – Mon Soccer
  ...parseNoDates('10/12, 11/23').map(date => ({ date, schoolId: 'sc_lakeside' })),
  // North Star – Mon Run Club
  ...parseNoDates('9/7, 9/28, 10/12').map(date => ({ date, schoolId: 'sc_northstar' })),
  // YCIS – Mon Basketball
  ...parseNoDates('11/23, 12/21, 12/28, 1/4, 1/18').map(date => ({ date, schoolId: 'sc_ycis' })),
  // Las Lomitas – Tue Basketball
  ...parseNoDates('11/10, 11/24').map(date => ({ date, schoolId: 'sc_laslom' })),
  // SVIS Clarke – Tue Basketball
  ...parseNoDates('10/13, 11/24').map(date => ({ date, schoolId: 'sc_svis_c' })),
  // San Miguel – Tue Basketball
  ...parseNoDates('10/6').map(date => ({ date, schoolId: 'sc_sanmig' })),
  // BHCS – Wed Tennis
  ...parseNoDates('10/7, 11/11, 11/25').map(date => ({ date, schoolId: 'sc_bhcs' })),
  // Oak Knoll – Wed Basketball
  ...parseNoDates('10/14, 11/11, 11/25').map(date => ({ date, schoolId: 'sc_oakknoll' })),
  // YCIS – Wed Soccer
  ...parseNoDates('9/30, 11/25, 12/23, 12/30').map(date => ({ date, schoolId: 'sc_ycis' })),
  // Addison – Wed Soccer
  ...parseNoDates('11/25').map(date => ({ date, schoolId: 'sc_addison' })),
  // La Entrada – Wed Basketball
  ...parseNoDates('11/11, 11/25').map(date => ({ date, schoolId: 'sc_laent' })),
  // Las Lomitas – Thu Cheer
  ...parseNoDates('11/12, 11/26').map(date => ({ date, schoolId: 'sc_laslom' })),
  // La Scuola – Thu Basketball
  ...parseNoDates('10/15').map(date => ({ date, schoolId: 'sc_lascuola' })),
  // CDS – Thu Basketball
  ...parseNoDates('11/12, 11/26').map(date => ({ date, schoolId: 'sc_cds' })),
  // BHCS – Fri Basketball
  ...parseNoDates('9/11, 10/2, 10/9, 10/30, 11/27').map(date => ({ date, schoolId: 'sc_bhcs' })),
  // La Scuola – Fri Soccer
  ...parseNoDates('10/9, 10/16').map(date => ({ date, schoolId: 'sc_lascuola' })),
  // SVIS Cohn – Fri Basketball
  ...parseNoDates('10/16').map(date => ({ date, schoolId: 'sc_svis_co' })),
  // YCIS – Thu Tennis
  ...parseNoDates('10/1, 10/15, 11/26, 12/24, 12/31').map(date => ({ date, schoolId: 'sc_ycis' })),
  // Synapse – Tue Basketball + Fri Cheer
  ...parseNoDates('10/13, 10/9').map(date => ({ date, schoolId: 'sc_synapse' })),
  // White Oaks – Mon Soccer
  ...parseNoDates('10/12').map(date => ({ date, schoolId: 'sc_whiteoaks' })),
];
