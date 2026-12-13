/* MediCare — طبقة البيانات والحالة (بديل الباك-إند)
   كل العمليات (الحجز، الطابور، السجل، الروشتة) هنا في صورة دوال JS
   بتعدل على بيانات محفوظة في localStorage، عشان الموقع يشتغل من غير سيرفر خالص. */

window.MC = window.MC || {};

(function () {
  var STORE_KEY = 'medicare_demo_v1';
  var SESSION_KEY = 'medicare_session_v1';

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function isoToday() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function nowTime() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  var DAYS_AR = {
    Saturday: 'السبت', Sunday: 'الأحد', Monday: 'الاثنين', Tuesday: 'الثلاثاء',
    Wednesday: 'الأربعاء', Thursday: 'الخميس', Friday: 'الجمعة'
  };
  var DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  var db = {
    data: null,

    load: function () {
      if (this.data) return this.data;
      var raw = null;
      try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
      if (raw) {
        try { this.data = JSON.parse(raw); } catch (e) { this.data = null; }
      }
      if (!this.data) {
        this.data = clone(window.MC_DATA);
        this.save();
      }
      return this.data;
    },

    save: function () {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(this.data)); } catch (e) { /* المتصفح قافل التخزين */ }
    },

    reset: function () {
      this.data = clone(window.MC_DATA);
      this.save();
    },

    nextId: function (list) {
      var max = 0;
      list.forEach(function (item) { if (item.id > max) max = item.id; });
      return max + 1;
    },

    /* ---------- استعلامات أساسية ---------- */
    specializations: function () { return this.load().specializations; },
    doctors: function () { return this.load().doctors; },
    patients: function () { return this.load().patients; },
    users: function () { return this.load().users; },
    appointments: function () { return this.load().appointments; },
    tickets: function () { return this.load().tickets; },
    records: function () { return this.load().records; },
    prescriptions: function () { return this.load().prescriptions; },
    plans: function () { return this.load().plans; },
    content: function () { return this.load().content; },

    specialization: function (id) {
      return this.specializations().filter(function (s) { return s.id === Number(id); })[0] || null;
    },
    specializationName: function (id) {
      var s = this.specialization(id);
      return s ? s.name : '';
    },
    doctor: function (id) {
      return this.doctors().filter(function (d) { return d.id === Number(id); })[0] || null;
    },
    doctorName: function (id) {
      var d = this.doctor(id);
      return d ? d.name : '';
    },
    patient: function (id) {
      return this.patients().filter(function (p) { return p.id === Number(id); })[0] || null;
    },
    patientName: function (id) {
      var p = this.patient(id);
      return p ? p.name : '';
    },
    appointment: function (id) {
      return this.appointments().filter(function (a) { return a.id === Number(id); })[0] || null;
    },
    ticket: function (id) {
      return this.tickets().filter(function (t) { return t.id === Number(id); })[0] || null;
    },
    record: function (id) {
      return this.records().filter(function (r) { return r.id === Number(id); })[0] || null;
    },

    dayName: function (isoDate) {
      var parts = String(isoDate).split('-');
      var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      return DAYS_EN[d.getDay()];
    },

    /* ---------- المواعيد ---------- */
    appointmentsFor: function (user) {
      var list = this.appointments().slice();
      if (!user) return [];
      if (user.role === 'Doctor') {
        list = list.filter(function (a) { return a.doctorId === user.doctorId; });
      } else if (user.role === 'Patient') {
        list = list.filter(function (a) { return a.patientId === user.patientId; });
      }
      return list.sort(function (a, b) {
        if (a.date === b.date) return a.start < b.start ? 1 : -1;
        return a.date < b.date ? 1 : -1;
      });
    },

    appointmentsOfPatient: function (patientId) {
      return this.appointments().filter(function (a) { return a.patientId === Number(patientId); });
    },

    appointmentsOfDoctor: function (doctorId) {
      return this.appointments().filter(function (a) { return a.doctorId === Number(doctorId); });
    },

    todayAppointments: function (doctorId) {
      var today = isoToday();
      return this.appointments().filter(function (a) {
        return a.date === today && (!doctorId || a.doctorId === Number(doctorId));
      });
    },

    bookedSlots: function (doctorId, date) {
      return this.appointments()
        .filter(function (a) {
          return a.doctorId === Number(doctorId) && a.date === date && a.status !== 'Cancelled';
        })
        .map(function (a) { return a.start; });
    },

    // نفس قواعد الحجز اللي كانت في AppointmentService: اليوم داخل ساعات العمل،
    // الوقت على شبكة المواعيد، مفيش حجز مزدوج، ومفيش وقت فات.
    book: function (opts) {
      var self = this;
      var user = MC.session.user();
      if (!user || user.role !== 'Patient') {
        return { ok: false, error: 'حجز المواعيد متاح لحسابات المرضى فقط، يرجى تسجيل الدخول بحساب مريض أولاً.' };
      }
      var doctor = this.doctor(opts.doctorId);
      if (!doctor) return { ok: false, error: 'الطبيب غير موجود.' };
      if (!doctor.active) return { ok: false, error: 'هذا الطبيب غير متاح للحجز حالياً.' };

      var date = opts.date;
      var start = opts.start;
      var end = opts.end;
      if (!date || !start || !end) return { ok: false, error: 'من فضلك اختر التاريخ والوقت.' };
      if (date < isoToday()) return { ok: false, error: 'لا يمكن الحجز في تاريخ سابق.' };

      var dayName = this.dayName(date);
      var shift = doctor.hours.filter(function (h) { return h.day === dayName; })[0];
      if (!shift) {
        var arabicDays = doctor.hours.map(function (h) { return DAYS_AR[h.day]; }).join(' • ');
        return { ok: false, error: 'الطبيب لا يعمل يوم ' + (DAYS_AR[dayName] || dayName) + '. أيام العمل: ' + arabicDays + '.' };
      }
      if (start < shift.start || end > shift.end) {
        return { ok: false, error: 'الوقت المختار خارج ساعات عمل الطبيب في هذا اليوم.' };
      }
      var minutes = function (t) { var p = t.split(':'); return Number(p[0]) * 60 + Number(p[1]); };
      if ((minutes(start) - minutes(shift.start)) % shift.slot !== 0) {
        return { ok: false, error: 'الوقت المختار غير متوافق مع مدة الكشف (' + shift.slot + ' دقيقة).' };
      }
      if (this.bookedSlots(doctor.id, date).indexOf(start) !== -1) {
        return { ok: false, error: 'هذا الموعد محجوز بالفعل، من فضلك اختر وقتاً آخر.' };
      }
      var clash = this.appointments().filter(function (a) {
        return a.patientId === user.patientId && a.date === date && a.start === start && a.status !== 'Cancelled';
      })[0];
      if (clash) return { ok: false, error: 'لديك حجز آخر في نفس الوقت.' };

      var appointment = {
        id: this.nextId(this.appointments()),
        patientId: user.patientId,
        doctorId: doctor.id,
        date: date,
        start: start,
        end: end,
        status: 'Scheduled',
        queueNumber: null
      };
      this.appointments().push(appointment);
      this.save();
      return { ok: true, appointment: appointment };
    },

    cancel: function (id) {
      var apt = this.appointment(id);
      if (!apt) return { ok: false, error: 'الحجز غير موجود.' };
      if (apt.status === 'Completed') return { ok: false, error: 'لا يمكن إلغاء حجز مكتمل.' };
      apt.status = 'Cancelled';
      this.save();
      return { ok: true };
    },

    /* ---------- الطابور الذكي ---------- */
    todayTickets: function () {
      var self = this;
      var today = isoToday();
      return this.tickets()
        .filter(function (t) {
          var apt = self.appointment(t.appointmentId);
          return apt && apt.date === today;
        })
        .sort(function (a, b) { return a.code < b.code ? -1 : 1; });
    },

    ticketOfPatient: function (patientId) {
      var list = this.todayTickets().filter(function (t) {
        return t.patientId === Number(patientId) && t.status !== 'Completed' && t.status !== 'Skipped';
      });
      return list[list.length - 1] || null;
    },

    ticketOfAppointment: function (appointmentId) {
      return this.tickets().filter(function (t) { return t.appointmentId === Number(appointmentId); })[0] || null;
    },

    servingTicket: function () {
      return this.todayTickets().filter(function (t) { return t.status === 'Serving'; })[0] || null;
    },

    calledTicket: function () {
      var called = this.todayTickets().filter(function (t) { return t.status === 'Called'; });
      return called[called.length - 1] || null;
    },

    waitingTickets: function () {
      return this.todayTickets().filter(function (t) { return t.status === 'Waiting'; });
    },

    estimatedWait: function (ticket) {
      if (!ticket) return 0;
      if (ticket.status === 'Serving') return 0;
      var list = this.todayTickets();
      var ahead = list.filter(function (t) {
        return (t.status === 'Waiting' || t.status === 'Called' || t.status === 'Serving') && t.code < ticket.code;
      }).length;
      return Math.max(0, ahead * 30);
    },

    checkIn: function (appointmentId) {
      var apt = this.appointment(Number(appointmentId));
      if (!apt) return { ok: false, error: 'الحجز غير موجود.' };
      if (apt.status === 'CheckedIn') return { ok: false, error: 'تم تسجيل حضور هذا الحجز بالفعل.' };
      if (apt.status === 'Cancelled') return { ok: false, error: 'لا يمكن تسجيل حضور حجز ملغي.' };
      if (apt.status === 'Completed') return { ok: false, error: 'هذا الحجز مكتمل بالفعل.' };
      if (apt.date !== isoToday()) {
        return { ok: false, error: 'تسجيل الحضور متاح في يوم الموعد فقط (' + apt.date + ').' };
      }

      var today = this.todayTickets();
      var maxNumber = 0;
      today.forEach(function (t) {
        var n = Number(String(t.code).replace('Q-', ''));
        if (n > maxNumber) maxNumber = n;
      });
      var nextNumber = maxNumber + 1;
      var code = 'Q-' + String(nextNumber).padStart(3, '0');
      var ticket = {
        id: this.nextId(this.tickets()),
        appointmentId: apt.id,
        doctorId: apt.doctorId,
        patientId: apt.patientId,
        code: code,
        status: 'Waiting',
        checkInTime: nowTime()
      };
      this.tickets().push(ticket);
      apt.status = 'CheckedIn';
      apt.queueNumber = nextNumber;
      this.save();
      return { ok: true, ticket: ticket, queueNumber: nextNumber };
    },

    updateTicketStatus: function (ticketId, status) {
      var ticket = this.ticket(ticketId);
      if (!ticket) return { ok: false, error: 'التذكرة غير موجودة.' };
      ticket.status = status;
      if (status === 'Completed') {
        var apt = this.appointment(ticket.appointmentId);
        if (apt) apt.status = 'Completed';
      }
      this.save();
      return { ok: true };
    },

    // نداء التذكرة التالية: الجاري كشفه يخلص، اللي اتنادى يدخل الكشف، وأول واحد في الانتظار يتنادى.
    callNext: function () {
      var list = this.todayTickets();
      var serving = list.filter(function (t) { return t.status === 'Serving'; })[0];
      var called = list.filter(function (t) { return t.status === 'Called'; })[0];
      var waiting = list.filter(function (t) { return t.status === 'Waiting'; })[0];
      if (serving) {
        serving.status = 'Completed';
        var apt = this.appointment(serving.appointmentId);
        if (apt) apt.status = 'Completed';
      }
      if (called) called.status = 'Serving';
      if (waiting) {
        waiting.status = 'Called';
        this.save();
        return { ok: true, ticket: waiting };
      }
      this.save();
      return { ok: false, error: 'لا توجد تذاكر في الانتظار حالياً.' };
    },

    /* ---------- السجل الطبي والروشتة والخطة ---------- */
    saveClinical: function (form) {
      var apt = this.appointment(form.appointmentId);
      if (!apt) return { ok: false, error: 'الحجز غير موجود.' };
      if (!form.symptoms || !form.diagnosis) return { ok: false, error: 'الأعراض والتشخيص مطلوبين.' };

      var record = {
        id: this.nextId(this.records()),
        appointmentId: apt.id,
        patientId: apt.patientId,
        doctorId: apt.doctorId,
        recordedAt: isoToday() + ' ' + nowTime(),
        bloodType: form.bloodType || '',
        allergies: form.allergies || '',
        chronic: form.chronic || '',
        symptoms: form.symptoms,
        diagnosis: form.diagnosis,
        notes: form.notes || ''
      };
      this.records().push(record);

      var meds = (form.meds || []).filter(function (m) { return m.name && m.name.trim() !== ''; });
      if (meds.length) {
        this.prescriptions().push({
          id: this.nextId(this.prescriptions()),
          recordId: record.id,
          patientId: record.patientId,
          doctorId: record.doctorId,
          date: isoToday(),
          status: 'Active',
          meds: meds,
          notes: form.prescriptionNotes || ''
        });
      }

      if (form.planDescription && form.planDescription.trim() !== '') {
        this.plans().push({
          id: this.nextId(this.plans()),
          recordId: record.id,
          patientId: record.patientId,
          doctorId: record.doctorId,
          startDate: form.planStart || isoToday(),
          endDate: form.planEnd || '',
          description: form.planDescription,
          status: 'Active'
        });
      }

      apt.status = 'Completed';
      this.save();
      return { ok: true, record: record };
    },

    completePlan: function (id) {
      var plan = this.plans().filter(function (p) { return p.id === Number(id); })[0];
      if (!plan) return { ok: false, error: 'الخطة غير موجودة.' };
      plan.status = 'Completed';
      this.save();
      return { ok: true };
    },

    /* ---------- المرضى والملف الشخصي ---------- */
    updatePatientProfile: function (userId, form) {
      var user = this.users().filter(function (u) { return u.id === Number(userId); })[0];
      if (!user) return { ok: false, error: 'المستخدم غير موجود.' };
      user.name = form.fullName || user.name;
      user.phone = form.phone || user.phone;
      if (user.patientId) {
        var patient = this.patient(user.patientId);
        if (patient) {
          patient.name = form.fullName || patient.name;
          patient.phone = form.phone || patient.phone;
          if (form.dob) patient.dob = form.dob;
          if (form.gender) patient.gender = form.gender;
          patient.address = form.address || '';
          patient.emergency = form.emergency || '';
        }
      }
      this.save();
      return { ok: true };
    },

    addPatient: function (form) {
      var exists = this.users().filter(function (u) { return u.email.toLowerCase() === form.email.toLowerCase(); })[0];
      if (exists) return { ok: false, error: 'هذا البريد الإلكتروني مسجل بالفعل.' };
      var patient = {
        id: this.nextId(this.patients()),
        name: form.fullName,
        phone: form.phone,
        dob: form.dob,
        gender: form.gender || 'Male',
        address: form.address || '',
        emergency: form.emergency || ''
      };
      this.patients().push(patient);
      this.users().push({
        id: this.nextId(this.users()),
        name: form.fullName,
        email: form.email,
        password: form.password,
        phone: form.phone,
        role: 'Patient',
        patientId: patient.id
      });
      this.save();
      return { ok: true, patient: patient };
    },

    /* ---------- لوحة الإدارة ---------- */
    addDoctor: function (form) {
      var exists = this.users().filter(function (u) { return u.email.toLowerCase() === form.email.toLowerCase(); })[0];
      if (exists) return { ok: false, error: 'هذا البريد الإلكتروني مسجل بالفعل.' };
      var doctor = {
        id: this.nextId(this.doctors()),
        name: form.fullName,
        email: form.email,
        phone: form.phone,
        specializationId: Number(form.specializationId),
        fee: Number(form.fee),
        years: Number(form.years),
        active: true,
        hours: [
          { day: 'Saturday', start: '09:00', end: '17:00', slot: 30 },
          { day: 'Monday', start: '09:00', end: '17:00', slot: 30 },
          { day: 'Wednesday', start: '09:00', end: '17:00', slot: 30 }
        ]
      };
      this.doctors().push(doctor);
      this.users().push({
        id: this.nextId(this.users()),
        name: form.fullName,
        email: form.email,
        password: form.password,
        phone: form.phone,
        role: 'Doctor',
        doctorId: doctor.id
      });
      this.save();
      return { ok: true, doctor: doctor };
    },

    toggleDoctor: function (id) {
      var doctor = this.doctor(id);
      if (!doctor) return { ok: false, error: 'الطبيب غير موجود.' };
      doctor.active = !doctor.active;
      this.save();
      return { ok: true, active: doctor.active };
    },

    addSpecialization: function (form) {
      if (!form.name) return { ok: false, error: 'اسم التخصص مطلوب.' };
      this.specializations().push({
        id: this.nextId(this.specializations()),
        name: form.name,
        description: form.description || ''
      });
      this.save();
      return { ok: true };
    },

    deleteSpecialization: function (id) {
      var used = this.doctors().filter(function (d) { return d.specializationId === Number(id); }).length;
      if (used > 0) return { ok: false, error: 'لا يمكن حذف تخصص مرتبط بـ ' + used + ' طبيب.' };
      var data = this.load();
      data.specializations = data.specializations.filter(function (s) { return s.id !== Number(id); });
      this.save();
      return { ok: true };
    },

    addReceptionist: function (form) {
      var exists = this.users().filter(function (u) { return u.email.toLowerCase() === form.email.toLowerCase(); })[0];
      if (exists) return { ok: false, error: 'هذا البريد الإلكتروني مسجل بالفعل.' };
      this.users().push({
        id: this.nextId(this.users()),
        name: form.fullName,
        email: form.email,
        password: form.password,
        phone: form.phone || '',
        role: 'Receptionist'
      });
      this.save();
      return { ok: true };
    },

    sendNotification: function (form) {
      if (!form.title || !form.message) return { ok: false, error: 'العنوان والرسالة مطلوبين.' };
      this.content().notifications.unshift({
        id: 'n' + Date.now(),
        title: form.title,
        message: form.message,
        target: form.targetRole || 'All',
        createdAt: isoToday() + ' ' + nowTime()
      });
      this.save();
      return { ok: true };
    },

    deleteNotification: function (id) {
      var c = this.content();
      c.notifications = c.notifications.filter(function (n) { return n.id !== id; });
      this.save();
      return { ok: true };
    },

    notificationsFor: function (role) {
      var list = this.content().notifications;
      if (role === 'Admin') return list.slice(0, 15);
      return list.filter(function (n) { return n.target === 'All' || n.target === role; }).slice(0, 10);
    },

    savePartner: function (form) {
      var c = this.content();
      if (form.id) {
        var found = c.partners.filter(function (p) { return p.id === form.id; })[0];
        if (found) { found.name = form.name; found.tag = form.tag; found.icon = form.icon; }
      } else {
        c.partners.push({ id: 'p' + Date.now(), name: form.name, tag: form.tag, icon: form.icon || 'building-2' });
      }
      this.save();
      return { ok: true };
    },

    deletePartner: function (id) {
      var c = this.content();
      c.partners = c.partners.filter(function (p) { return p.id !== id; });
      this.save();
      return { ok: true };
    },

    saveFaq: function (form) {
      var c = this.content();
      if (form.id) {
        var found = c.faqs.filter(function (f) { return f.id === form.id; })[0];
        if (found) { found.question = form.question; found.answer = form.answer; }
      } else {
        c.faqs.push({ id: 'f' + Date.now(), question: form.question, answer: form.answer });
      }
      this.save();
      return { ok: true };
    },

    deleteFaq: function (id) {
      var c = this.content();
      c.faqs = c.faqs.filter(function (f) { return f.id !== id; });
      this.save();
      return { ok: true };
    },

    saveTestimonial: function (form) {
      var c = this.content();
      if (form.id) {
        var found = c.testimonials.filter(function (t) { return t.id === form.id; })[0];
        if (found) {
          found.name = form.name; found.role = form.role; found.tag = form.tag;
          found.rating = form.rating; found.quote = form.quote;
        }
      } else {
        c.testimonials.push({
          id: 't' + Date.now(), name: form.name, role: form.role, tag: form.tag,
          rating: form.rating || '5.0', quote: form.quote
        });
      }
      this.save();
      return { ok: true };
    },

    deleteTestimonial: function (id) {
      var c = this.content();
      c.testimonials = c.testimonials.filter(function (t) { return t.id !== id; });
      this.save();
      return { ok: true };
    },

    /* ---------- ساعات العمل ---------- */
    addWorkingHour: function (doctorId, form) {
      var doctor = this.doctor(doctorId);
      if (!doctor) return { ok: false, error: 'الطبيب غير موجود.' };
      if (form.start >= form.end) return { ok: false, error: 'وقت البداية يجب أن يكون قبل وقت النهاية.' };
      var clash = doctor.hours.filter(function (h) {
        return h.day === form.day && form.start < h.end && form.end > h.start;
      })[0];
      if (clash) return { ok: false, error: 'يوجد تعارض مع ميعاد آخر في نفس اليوم (' + clash.start + ' - ' + clash.end + ').' };
      doctor.hours.push({
        day: form.day,
        start: form.start,
        end: form.end,
        slot: Number(form.slot) || 30
      });
      this.save();
      return { ok: true };
    },

    deleteWorkingHour: function (doctorId, index) {
      var doctor = this.doctor(doctorId);
      if (!doctor) return { ok: false, error: 'الطبيب غير موجود.' };
      doctor.hours.splice(Number(index), 1);
      this.save();
      return { ok: true };
    }
  };

  /* ---------- الجلسة (مين مسجل الدخول) ---------- */
  var session = {
    login: function (email, password) {
      var user = db.users().filter(function (u) {
        return u.email.toLowerCase() === String(email || '').toLowerCase() && u.password === password;
      })[0];
      if (!user) return { ok: false, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' };
      try { localStorage.setItem(SESSION_KEY, String(user.id)); } catch (e) { /* ignore */ }
      return { ok: true, user: user };
    },

    logout: function () {
      try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    },

    user: function () {
      var id = null;
      try { id = localStorage.getItem(SESSION_KEY); } catch (e) { id = null; }
      if (!id) return null;
      return db.users().filter(function (u) { return String(u.id) === String(id); })[0] || null;
    },

    role: function () {
      var user = this.user();
      return user ? user.role : 'Guest';
    }
  };

  MC.db = db;
  MC.session = session;
  MC.helpers = { isoToday: isoToday, nowTime: nowTime, DAYS_AR: DAYS_AR };
})();
