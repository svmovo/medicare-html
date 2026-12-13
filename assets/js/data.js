/* MediCare — بيانات تجريبية (Demo seed data)
   داتا العيادة التجريبية اللي الموقع بيرسم منها كل الصفحات، بـ HTML/CSS/JS بس.
   كل البيانات هنا وهمية للعرض، وبتتحفظ في المتصفح (localStorage) بعد أول تشغيل. */

(function () {
  // تواريخ نسبية عشان الديمو يفضل فيه مواعيد "النهاردة" في أي يوم يتفتح فيه
  function iso(offsetDays) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + (offsetDays || 0));
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  // أقرب يوم اثنين (يوم عمل للعيادة) للبيانات التجريبية
  function nextMonday() {
    for (var i = 1; i <= 14; i++) {
      var d = new Date();
      d.setDate(d.getDate() + i);
      if (d.getDay() === 1) {
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      }
    }
    return iso(1);
  }

  var hours = [
    { day: 'Saturday', start: '09:00', end: '17:00', slot: 30 },
    { day: 'Monday', start: '09:00', end: '17:00', slot: 30 },
    { day: 'Wednesday', start: '09:00', end: '17:00', slot: 30 }
  ];

  window.MC_DATA = {
    specializations: [
      { id: 1, name: 'أمراض القلب والأوعية الدموية', description: 'تشخيص وعلاج أمراض القلب وارتفاع ضغط الدم والشرايين' },
      { id: 2, name: 'طب الأطفال وحديثي الولادة', description: 'رعاية شاملة للأطفال وحديثي الولادة ومتابعة النمو والتطعيمات' },
      { id: 3, name: 'الأمراض الجلدية والتجميل', description: 'علاج أمراض الجلد والحساسية والإكزيما والعلاج بالليزر' },
      { id: 4, name: 'جراحة العظام والمفاصل', description: 'علاج آلام المفاصل والعمود الفقري وإصابات الملاعب' },
      { id: 5, name: 'المخ والأعصاب', description: 'تشخيص وعلاج الصداع النصفي والتهاب الأعصاب واضطرابات النوم' },
      { id: 6, name: 'الباطنة العامة والجهاز الهضمي', description: 'علاج الأمراض الباطنية والسكري والغدد الصماء والجهاز الهضمي' }
    ],

    doctors: [
      { id: 1, name: 'د. أحمد حسن', email: 'dr.ahmed@medicare.com', phone: '01011111111', specializationId: 1, fee: 400, years: 12, active: true, hours: hours },
      { id: 2, name: 'د. سارة مصطفى', email: 'dr.sara@medicare.com', phone: '01022222222', specializationId: 2, fee: 300, years: 8, active: true, hours: hours },
      { id: 3, name: 'د. عمر خالد', email: 'dr.omar@medicare.com', phone: '01033333333', specializationId: 3, fee: 350, years: 10, active: true, hours: hours }
    ],

    patients: [
      { id: 1, name: 'محمد علي', phone: '01044444444', dob: '1995-05-15', gender: 'Male', address: 'الإسكندرية، مصر', emergency: '01055555555' },
      { id: 2, name: 'سارة إبراهيم', phone: '01066666666', dob: '1990-02-08', gender: 'Female', address: 'دمنهور، البحيرة', emergency: '01077777777' },
      { id: 3, name: 'خالد محمود', phone: '01088888888', dob: '1987-11-30', gender: 'Male', address: 'القاهرة، مصر', emergency: '01099999999' },
      { id: 4, name: 'منى عبد الله', phone: '01111111111', dob: '1998-07-19', gender: 'Female', address: 'الإسكندرية، مصر', emergency: '01122222222' }
    ],

    // حسابات الدخول التجريبية
    users: [
      { id: 1, name: 'مدير النظام', email: 'admin@medicare.com', password: 'Admin@123', phone: '01000000000', role: 'Admin' },
      { id: 2, name: 'موظف الاستقبال', email: 'reception@medicare.com', password: 'Reception@123', phone: '01099999999', role: 'Receptionist' },
      { id: 3, name: 'د. أحمد حسن', email: 'dr.ahmed@medicare.com', password: 'Doctor@123', phone: '01011111111', role: 'Doctor', doctorId: 1 },
      { id: 4, name: 'د. سارة مصطفى', email: 'dr.sara@medicare.com', password: 'Doctor@123', phone: '01022222222', role: 'Doctor', doctorId: 2 },
      { id: 5, name: 'د. عمر خالد', email: 'dr.omar@medicare.com', password: 'Doctor@123', phone: '01033333333', role: 'Doctor', doctorId: 3 },
      { id: 6, name: 'محمد علي', email: 'patient@medicare.com', password: 'Patient@123', phone: '01044444444', role: 'Patient', patientId: 1 }
    ],

    appointments: [
      { id: 1, patientId: 3, doctorId: 1, date: iso(0), start: '09:00', end: '09:30', status: 'CheckedIn', queueNumber: 1 },
      { id: 2, patientId: 2, doctorId: 1, date: iso(0), start: '09:30', end: '10:00', status: 'CheckedIn', queueNumber: 2 },
      { id: 3, patientId: 4, doctorId: 2, date: iso(0), start: '10:00', end: '10:30', status: 'CheckedIn', queueNumber: 3 },
      { id: 4, patientId: 1, doctorId: 1, date: iso(0), start: '10:30', end: '11:00', status: 'Scheduled', queueNumber: null },
      { id: 5, patientId: 1, doctorId: 1, date: iso(-3), start: '11:00', end: '11:30', status: 'Completed', queueNumber: null },
      { id: 6, patientId: 1, doctorId: 2, date: nextMonday(), start: '12:00', end: '12:30', status: 'Scheduled', queueNumber: null }
    ],

    tickets: [
      { id: 1, appointmentId: 1, doctorId: 1, patientId: 3, code: 'Q-001', status: 'Serving', checkInTime: '08:55' },
      { id: 2, appointmentId: 2, doctorId: 1, patientId: 2, code: 'Q-002', status: 'Waiting', checkInTime: '09:05' },
      { id: 3, appointmentId: 3, doctorId: 2, patientId: 4, code: 'Q-003', status: 'Waiting', checkInTime: '09:20' }
    ],

    records: [
      {
        id: 1, appointmentId: 5, patientId: 1, doctorId: 1, recordedAt: iso(-3) + ' 11:32',
        bloodType: 'O+', allergies: 'البنسلين', chronic: 'ارتفاع ضغط الدم',
        symptoms: 'دوخة عند الوقوف، صداع متكرر في مؤخرة الرأس، وضيق نفس بسيط مع المجهود.',
        diagnosis: 'ارتفاع في ضغط الدم مع إجهاد عضلي بالرقبة',
        notes: 'مطلوب قياس الضغط مرتين يومياً لمدة أسبوع، ومراجعة بعد أسبوعين مع نتائج القياسات.'
      }
    ],

    prescriptions: [
      {
        id: 1, recordId: 1, patientId: 1, doctorId: 1, date: iso(-3), status: 'Active',
        meds: [
          { name: 'Concor 5mg', dosage: '5mg', frequency: 'مرة صباحاً', duration: '30 يوماً' },
          { name: 'Panadol Extra', dosage: 'قرص', frequency: 'عند اللزوم', duration: '5 أيام' }
        ],
        notes: 'يؤخذ Concor بعد الفطار، ويُمنع تناوله عند النهوض مباشرة.'
      }
    ],

    plans: [
      {
        id: 1, recordId: 1, patientId: 1, doctorId: 1, startDate: iso(-3), endDate: iso(11),
        description: 'متابعة ضغط الدم أسبوعياً، تقليل الملح والكافيين، مشي 20 دقيقة يومياً، وإعادة رسم القلب عند المراجعة.',
        status: 'Active'
      }
    ],

    content: {
      notifications: [
        { id: 'n1', title: 'أهلاً بك في MediCare', message: 'يمكنك حجز مواعيدك ومتابعة دورك في الطابور الذكي بسهولة تامة.', target: 'Patient', createdAt: iso(0) + ' 08:30' },
        { id: 'n2', title: 'تحديث جدول العيادات', message: 'يرجى مراجعة مواعيد العمل الأسبوعية وتأكيد الحضور للمرضى.', target: 'Doctor', createdAt: iso(0) + ' 09:15' },
        { id: 'n3', title: 'تنبيه الطابور الذكي', message: 'خدمة تسجيل الوصول السريع بـ QR Code مفعلة بجميع العيادات اليوم.', target: 'All', createdAt: iso(0) + ' 09:40' }
      ],
      partners: [
        { id: 'p1', name: 'مركز النخبة للقلب والقسطرة', tag: 'شريك طبي معتمد', icon: 'heart-pulse' },
        { id: 'p2', name: 'عيادات دار الشفاء التخصصية', tag: 'فرع المهندسين والتجمع', icon: 'building-2' },
        { id: 'p3', name: 'مركز الرواد لجراحة العظام والمفاصل', tag: 'تأهيل ومناظير', icon: 'bone' },
        { id: 'p4', name: 'مختبرات ألفا كير للتحاليل الطبية', tag: 'ربط رقمي للتحاليل', icon: 'activity' },
        { id: 'p5', name: 'مركز النور لطب الأطفال وحديثي الولادة', tag: 'رعاية متكاملة', icon: 'baby' },
        { id: 'p6', name: 'عيادات ديرما لايف للجلدية والليزر', tag: 'تجميل وعلاج ضوئي', icon: 'sparkles' }
      ],
      faqs: [
        { id: 'f1', question: 'كيف يمنع النظام مشكلة الحجز المزدوج لنفس الموعد؟', answer: 'يتحقق النظام تلقائياً من توفر الموعد في اللحظة نفسها قبل تأكيد الحجز، فلا يمكن لمريضين حجز نفس الوقت عند نفس الطبيب.' },
        { id: 'f2', question: 'كيف يعمل الطابور الافتراضي بـ QR Code؟ وهل يظهر اسمي على الشاشة؟', answer: 'عند تسجيل حضورك تحصل على رقم تذكرة خاص بك (مثل Q-001). شاشة صالة الانتظار تعرض أرقام التذاكر فقط حفاظاً على خصوصيتك الكاملة.' },
        { id: 'f3', question: 'ما الفرق بين الروشتة الطبية والخطة العلاجية داخل حسابي؟', answer: 'الروشتة تضم الأدوية والجرعات وهي جاهزة للطباعة، بينما الخطة العلاجية تشمل برنامج المتابعة ومواعيد المراجعة التي يحددها طبيبك.' },
        { id: 'f4', question: 'هل يمكنني تعديل بياناتي الشخصية بعد إنشاء الحساب؟', answer: 'نعم، يمكنك الدخول إلى صفحة الملف الشخصي والضغط على زر تعديل البيانات لتحديث رقم الهاتف أو العنوان أو رقم الطوارئ في أي وقت.' }
      ],
      testimonials: [
        { id: 't1', name: 'أ. سامح عبد الفتاح', role: 'مريض بعيادة القلب والأوعية', tag: 'تجربة الطابور الذكي QR', rating: '5.0', quote: 'أول مرة أدخل عيادة وأنا عارف بالضبط قدامي كام مريض ووقت الانتظار التقريبي من موبايلي بعد مسح الـ QR Code بدون زحمة أو توتر.' },
        { id: 't2', name: 'م. نهى الكيلاني', role: 'والدة طفل بعيادة الأطفال', tag: 'الروشتة والخطة العلاجية', rating: '5.0', quote: 'فكرة الخطة العلاجية المكتوبة والروشتة الرقمية ممتازة جداً! بقيت عارفة مواعيد الدواء والتحاليل المطلوبة لطفلي خطوة بخطوة.' },
        { id: 't3', name: 'م. زياد الشامي', role: 'مريض بعيادة جراحة العظام', tag: 'سرعة الحجز والخصوصية', rating: '4.9', quote: 'حجزت موعدي في أقل من دقيقة، وشاشة صالة الانتظار كانت بتعرض رقم تذكرتي بس بدون اسمي وده قمة الاحترام لخصوصية المريض.' }
      ]
    }
  };
})();
