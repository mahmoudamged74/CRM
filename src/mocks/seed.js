import dayjs from 'dayjs'
import { generateSchedule } from '@/utils/installments'
import { uuid } from '@/utils/id'

const id = uuid

export function buildSeed() {
  const t = dayjs()
  const iso = (d) => d.toISOString()
  const at = (dayOffset, hour, minute = 0) =>
    iso(t.add(dayOffset, 'day').hour(hour).minute(minute).second(0).millisecond(0))

  // ---------- Users ----------
  const admin = {
    id: id(),
    name: 'مدير النظام',
    email: 'admin@wasl.app',
    phone: '0500000001',
    role: 'admin',
    isActive: true,
    password: 'Admin@123',
    lastLoginAt: null,
    createdAt: iso(t.subtract(60, 'day')),
  }
  const sara = {
    id: id(),
    name: 'سارة علي',
    email: 'sara@wasl.app',
    phone: '0500000002',
    role: 'employee',
    isActive: true,
    password: 'Employee@123',
    lastLoginAt: null,
    createdAt: iso(t.subtract(50, 'day')),
  }
  const mohamed = {
    id: id(),
    name: 'محمد حسن',
    email: 'mohamed@wasl.app',
    phone: '0500000003',
    role: 'employee',
    isActive: true,
    password: 'Employee@123',
    lastLoginAt: null,
    createdAt: iso(t.subtract(40, 'day')),
  }
  const users = [admin, sara, mohamed]

  // ---------- Clients ----------
  const base = (over) => ({
    id: id(),
    phone: '',
    secondaryPhone: '',
    email: '',
    address: '',
    city: '',
    nationalId: '',
    jobTitle: '',
    commercialRegister: '',
    taxNumber: '',
    industry: '',
    website: '',
    contacts: [],
    status: 'active',
    source: 'referral',
    tags: [],
    description: '',
    createdById: admin.id,
    ...over,
    updatedAt: over.createdAt,
  })

  const c1 = base({
    type: 'individual',
    name: 'أحمد محمود السيد',
    phone: '0501234567',
    email: 'ahmed.mahmoud@example.com',
    city: 'الرياض',
    address: 'حي الملقا - طريق الملك فهد',
    jobTitle: 'مهندس مدني',
    status: 'active',
    source: 'referral',
    tags: ['VIP'],
    assignedToId: sara.id,
    description: 'عميل مهتم بوحدة سكنية في شمال الرياض.',
    createdAt: iso(t.subtract(30, 'day')),
  })
  const c2 = base({
    type: 'company',
    name: 'شركة الراية للمقاولات',
    phone: '0112345678',
    email: 'info@alraya-contracting.example',
    city: 'جدة',
    address: 'حي الروضة - شارع الأمير سلطان',
    commercialRegister: '4030123456',
    taxNumber: '310123456700003',
    industry: 'مقاولات',
    website: 'https://alraya-contracting.example',
    status: 'active',
    source: 'website',
    tags: ['شركات', 'VIP'],
    assignedToId: mohamed.id,
    contacts: [
      { id: id(), name: 'م. خالد عبد الرحمن', position: 'المدير التنفيذي', phone: '0551122334', email: 'khaled@alraya-contracting.example' },
      { id: id(), name: 'منى فؤاد', position: 'مدير الحسابات', phone: '0562233445', email: 'mona@alraya-contracting.example' },
    ],
    createdAt: iso(t.subtract(25, 'day')),
  })
  const c3 = base({
    type: 'individual',
    name: 'سارة إبراهيم',
    phone: '0509876543',
    city: 'الدمام',
    status: 'lead',
    source: 'social_media',
    tags: ['إنستغرام'],
    assignedToId: sara.id,
    createdAt: iso(t.subtract(5, 'day')),
  })
  const c4 = base({
    type: 'company',
    name: 'مؤسسة الأفق للتجارة',
    phone: '0133221100',
    city: 'الخبر',
    industry: 'تجارة جملة',
    status: 'lead',
    source: 'call',
    assignedToId: mohamed.id,
    contacts: [{ id: id(), name: 'حسام الدين علي', position: 'مدير المشتريات', phone: '0545666777', email: '' }],
    createdAt: iso(t.subtract(3, 'day')),
  })
  const c5 = base({
    type: 'individual',
    name: 'محمد عبد الله حسن',
    phone: '0531222333',
    city: 'الرياض',
    address: 'حي النرجس',
    nationalId: '1012345678',
    status: 'active',
    source: 'walk_in',
    tags: ['أقساط'],
    assignedToId: sara.id,
    createdAt: iso(t.subtract(70, 'day')),
  })
  const c6 = base({
    type: 'company',
    name: 'شركة دلتا للأنظمة',
    phone: '0142233445',
    city: 'المدينة المنورة',
    industry: 'تكنولوجيا',
    status: 'inactive',
    source: 'other',
    assignedToId: mohamed.id,
    createdAt: iso(t.subtract(90, 'day')),
  })
  const c7 = base({
    type: 'individual',
    name: 'ياسمين خالد',
    phone: '0597778889',
    email: 'yasmin.k@example.com',
    city: 'مكة المكرمة',
    status: 'active',
    source: 'referral',
    assignedToId: sara.id,
    createdAt: iso(t.subtract(12, 'day')),
  })
  const c8 = base({
    type: 'company',
    name: 'Global Tech Solutions',
    phone: '0115550000',
    email: 'contact@globaltech.example',
    city: 'Riyadh',
    industry: 'Software',
    status: 'active',
    source: 'website',
    tags: ['Enterprise'],
    assignedToId: admin.id,
    contacts: [{ id: id(), name: 'Omar Fathy', position: 'CTO', phone: '0509998887', email: 'omar@globaltech.example' }],
    createdAt: iso(t.subtract(8, 'day')),
  })
  const clients = [c1, c2, c3, c4, c5, c6, c7, c8]

  // ---------- Notes ----------
  const note = (clientId, type, content, createdById, createdAt, taskId = null) => ({
    id: id(),
    clientId,
    type,
    content,
    taskId,
    createdById,
    createdAt,
    updatedAt: createdAt,
  })
  const notes = [
    note(c1.id, 'call', 'تم التواصل مع العميل وشرح المشروع، وأبدى اهتمامه بالوحدات ذات الثلاث غرف وطلب عرض أسعار.', sara.id, at(-6, 11)),
    note(c1.id, 'meeting', 'اجتماع في المكتب، تم عرض الأسعار وخطط السداد، وسيعود العميل بالرد بعد التشاور مع أسرته.', sara.id, at(-2, 13)),
    note(c2.id, 'email', 'تم إرسال العرض الفني والمالي للمدير التنفيذي.', mohamed.id, at(-10, 10)),
    note(c2.id, 'meeting', 'تم توقيع العقد. الدفعة المقدمة 50,000 والباقي على 5 أقساط ربع سنوية.', mohamed.id, at(-4, 12)),
    note(c3.id, 'whatsapp', 'استفسرت العميلة عن الأسعار من خلال إعلان إنستغرام، وتم إرسال الكتالوج.', sara.id, at(-1, 16)),
    note(c4.id, 'call', 'مكالمة تعريفية مع مدير المشتريات، وطلب ترتيب زيارة للمعرض.', mohamed.id, at(-2, 10)),
    note(c5.id, 'visit', 'تم التعاقد وتسليم جدول الأقساط للعميل.', sara.id, at(-65, 12)),
    note(c8.id, 'meeting', 'Kick-off meeting with the CTO. They need a proposal for 50 users.', admin.id, at(-3, 14)),
  ]

  // ---------- Tasks ----------
  const task = (over) => ({
    id: id(),
    description: '',
    noteId: null,
    status: 'pending',
    result: '',
    completedAt: null,
    completedById: null,
    createdById: over.assignedToId,
    createdAt: at(-3, 9),
    ...over,
    updatedAt: over.createdAt || at(-3, 9),
  })
  const tasks = [
    task({ clientId: c1.id, noteId: notes[1].id, title: 'متابعة رد العميل على عرض الأسعار', type: 'call', dueAt: at(0, Math.min(t.hour() + 1, 22), 30), assignedToId: sara.id }),
    task({ clientId: c3.id, noteId: notes[4].id, title: 'الاتصال بالعميلة لتحديد موعد زيارة', type: 'call', dueAt: at(0, Math.min(t.hour() + 3, 23)), assignedToId: sara.id }),
    task({ clientId: c4.id, noteId: notes[5].id, title: 'زيارة المعرض مع مدير المشتريات', type: 'visit', dueAt: at(-1, 12), assignedToId: mohamed.id }),
    task({ clientId: c7.id, title: 'إرسال العقد للمراجعة', type: 'other', dueAt: at(-2, 15), assignedToId: sara.id }),
    task({ clientId: c8.id, noteId: notes[7].id, title: 'Send proposal for 50 users', type: 'other', dueAt: at(1, 11), assignedToId: admin.id, createdById: admin.id }),
    task({ clientId: c2.id, title: 'اجتماع متابعة سير العمل', type: 'meeting', dueAt: at(3, 13), assignedToId: mohamed.id }),
    task({ clientId: c5.id, title: 'تذكير العميل بالقسط المتأخر', type: 'payment', dueAt: at(1, 10), assignedToId: sara.id }),
    task({ clientId: c6.id, title: 'محاولة إعادة تنشيط العميل', type: 'call', dueAt: at(7, 12), assignedToId: mohamed.id }),
    task({
      clientId: c1.id,
      noteId: notes[0].id,
      title: 'تحديد ميعاد اجتماع لعرض الأسعار',
      type: 'call',
      dueAt: at(-3, 11),
      assignedToId: sara.id,
      status: 'done',
      result: 'تم تحديد الاجتماع.',
      completedAt: at(-3, 11, 20),
      completedById: sara.id,
    }),
  ]

  // ---------- Payment plans ----------
  const plans = []
  const installments = []
  const payments = []

  const addPlan = (client, over, paidNumbers = []) => {
    const plan = {
      id: id(),
      clientId: client.id,
      currency: 'SAR',
      notes: '',
      createdById: client.assignedToId,
      createdAt: over.startDate ? dayjs(over.startDate).toISOString() : iso(t),
      ...over,
    }
    plans.push(plan)
    generateSchedule(plan).forEach((row) => {
      const inst = {
        id: id(),
        planId: plan.id,
        clientId: client.id,
        number: row.number,
        amount: row.amount,
        dueDate: row.dueDate,
        isDownPayment: row.isDownPayment,
        paidAmount: 0,
      }
      if (paidNumbers.includes(row.number)) {
        inst.paidAmount = row.amount
        payments.push({
          id: id(),
          installmentId: inst.id,
          planId: plan.id,
          clientId: client.id,
          amount: row.amount,
          paidAt: row.dueDate,
          method: 'cash',
          note: '',
          createdById: client.assignedToId,
          createdAt: dayjs(row.dueDate).toISOString(),
        })
      }
      installments.push(inst)
    })
  }

  addPlan(
    c5,
    {
      title: 'عقد وحدة سكنية - حي النرجس',
      totalAmount: 120000,
      downPayment: 20000,
      installmentsCount: 10,
      frequency: 'monthly',
      startDate: t.subtract(65, 'day').format('YYYY-MM-DD'),
      firstDueDate: t.subtract(35, 'day').format('YYYY-MM-DD'),
    },
    [0, 1],
  )
  addPlan(
    c2,
    {
      title: 'عقد توريد وتركيب',
      totalAmount: 300000,
      downPayment: 50000,
      installmentsCount: 5,
      frequency: 'quarterly',
      startDate: t.subtract(4, 'day').format('YYYY-MM-DD'),
      firstDueDate: t.add(5, 'day').format('YYYY-MM-DD'),
    },
    [0],
  )
  addPlan(c7, {
    title: 'باقة خدمات سنوية',
    totalAmount: 24000,
    downPayment: 0,
    installmentsCount: 4,
    frequency: 'quarterly',
    startDate: t.format('YYYY-MM-DD'),
    firstDueDate: t.add(2, 'day').format('YYYY-MM-DD'),
  })

  // custom payments (mode "manual"): amounts and dates agreed with the client
  {
    const plan = {
      id: id(),
      clientId: c8.id,
      mode: 'manual',
      title: 'مشروع تطوير نظام داخلي',
      totalAmount: 50000,
      downPayment: 0,
      installmentsCount: 3,
      frequency: null,
      startDate: t.subtract(6, 'day').format('YYYY-MM-DD'),
      firstDueDate: t.subtract(6, 'day').format('YYYY-MM-DD'),
      currency: 'SAR',
      notes: 'الدفعات حسب مراحل التسليم',
      createdById: admin.id,
      createdAt: iso(t.subtract(6, 'day')),
    }
    plans.push(plan)
    const rows = [
      { amount: 25000, dueDate: t.subtract(6, 'day').format('YYYY-MM-DD'), note: 'عند توقيع العقد', paid: true },
      { amount: 15000, dueDate: t.add(20, 'day').format('YYYY-MM-DD'), note: 'بعد تسليم المرحلة الأولى' },
      { amount: 10000, dueDate: t.add(50, 'day').format('YYYY-MM-DD'), note: 'عند التسليم النهائي' },
    ]
    rows.forEach((r, i) => {
      const inst = { id: id(), planId: plan.id, clientId: c8.id, number: i + 1, isDownPayment: false, amount: r.amount, dueDate: r.dueDate, note: r.note, paidAmount: r.paid ? r.amount : 0 }
      installments.push(inst)
      if (r.paid) {
        payments.push({ id: id(), installmentId: inst.id, planId: plan.id, clientId: c8.id, amount: r.amount, paidAt: r.dueDate, method: 'bank_transfer', note: '', createdById: admin.id, createdAt: dayjs(r.dueDate).toISOString() })
      }
    })
  }

  return {
    users,
    sessions: {},
    clients,
    notes,
    tasks,
    plans,
    installments,
    payments,
    attachments: [],
    notifications: [],
    notificationKeys: [],
  }
}
