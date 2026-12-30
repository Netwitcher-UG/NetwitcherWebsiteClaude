import type { Offer, Scope, SpLocale } from "./service-pages";

/** Interface wording of the service pages. Everything about a service itself (texts, prices, terms) comes from the Hub. */
const M = {
  // key: [ar, de, en]
  skip: ["انتقل إلى المحتوى", "Zum Inhalt springen", "Skip to content"],
  menu: ["القائمة", "Menü", "Menu"],
  close: ["إغلاق", "Schließen", "Close"],
  home: ["الصفحة الرئيسية", "Startseite", "Home"],
  services: ["خدماتنا", "Leistungen", "Services"],
  work: ["أعمالنا", "Arbeiten", "Our work"],
  about: ["من نحن", "Über uns", "About us"],
  contact: ["تواصل معنا", "Kontakt", "Contact"],
  imprint: ["بيانات الشركة", "Impressum", "Legal notice (German)"],
  privacy: ["الخصوصية", "Datenschutz", "Privacy (German)"],
  terms: ["الشروط والأحكام", "AGB", "Terms (German)"],
  cookies: ["إعدادات الخصوصية", "Cookie-Einstellungen", "Cookie settings"],
  languages: ["اللغة", "Sprache", "Language"],
  whatsapp: ["راسلنا على واتساب", "Per WhatsApp schreiben", "Message us on WhatsApp"],
  from: ["ابتداءً من", "ab", "from"],
  price: ["السعر", "Preis", "Price"],
  perMonth: ["شهريًا", "pro Monat", "per month"],
  once: ["مرة واحدة", "einmalig", "one-off"],
  net: ["قبل الضريبة", "netto", "net"],
  // Under every price. Which sentence fits depends on what the last step is: a payment, a request or a written quote.
  vatNotePay: ["هذا السعر قبل الضريبة. تُضاف ضريبة القيمة المضافة ({rate}%) ويظهر السعر النهائي في الخطوة الأخيرة عند الدفع.", "Preis zzgl. {rate} % MwSt. Die MwSt. kommt im letzten Schritt beim Bezahlen dazu, dort siehst du den Endpreis.", "Price before VAT. {rate}% VAT is added in the last step at payment, where you see the final price."],
  vatNote: ["هذا السعر قبل الضريبة. تُضاف ضريبة القيمة المضافة ({rate}%) ويظهر السعر النهائي في الخطوة الأخيرة.", "Preis zzgl. {rate} % MwSt. Die MwSt. kommt im letzten Schritt dazu, dort siehst du den Endpreis.", "Price before VAT. {rate}% VAT is added in the last step, where you see the final price."],
  // An offer named as a later choice is not part of this order, so no last step is promised.
  vatNoteLater: ["هذا السعر قبل الضريبة. تُضاف ضريبة القيمة المضافة ({rate}%).", "Preis zzgl. {rate} % MwSt.", "Price before VAT. {rate}% VAT is added."],
  vatNoteQuote: ["هذا السعر قبل الضريبة. السعر النهائي مع ضريبة القيمة المضافة ({rate}%) يصلك في عرض السعر.", "Preis zzgl. {rate} % MwSt. Den Endpreis mit MwSt. nennt dir dein Angebot.", "Price before VAT. Your quote states the final price including {rate}% VAT."],
  regular: ["السعر العادي", "Regulärer Preis", "Regular price"],
  free: ["مجانًا", "Kostenlos", "Free"],
  onRequest: ["حسب الطلب", "Auf Anfrage", "On request"],
  recommended: ["نوصي بها", "Unsere Empfehlung", "Our suggestion"],
  choose: ["اختر هذه الباقة", "Dieses Paket wählen", "Choose this package"],
  chooseQuote: ["اطلب عرض سعر", "Angebot anfragen", "Ask for a quote"],
  offersTitle: ["الباقات والأسعار", "Pakete und Preise", "Packages and prices"],
  offersQuote: ["أسعار البداية. يصلك السعر النهائي في عرض مكتوب بعد معرفة التفاصيل.", "Startpreise. Den Endpreis bekommst du als schriftliches Angebot, sobald wir die Details kennen.", "Starting prices. You get the final price as a written quote once we know the details."],
  inPackage: ["ماذا تشمل الباقة؟", "Was ist im Paket enthalten?", "What is in the package?"],
  notIncluded: ["غير مشمول", "Nicht enthalten", "Not included"],
  included: ["ما يشمله السعر", "Das ist enthalten", "What is included"],
  steps: ["كيف تسير الأمور", "So läuft es ab", "How it works"],
  fit: ["تناسبك إذا", "Passt zu dir, wenn", "A good fit if"],
  faq: ["أسئلة شائعة", "Häufige Fragen", "Common questions"],
  reviews: ["ماذا يقول عملاؤنا", "Das sagen Kunden", "What clients say"],
  extrasRequest: ["إضافات ممكنة حسب الطلب", "Auf Anfrage möglich", "Available on request"],
  play: ["تشغيل الفيديو", "Video abspielen", "Play video"],
  editImage: ["تعديل الصورة", "Bild bearbeiten", "Edit picture"],
  editingImage: ["اسحب الصورة لتحريكها", "Bild ziehen zum Verschieben", "Drag the picture to move it"],
  pause: ["إيقاف الفيديو", "Video anhalten", "Pause video"],
  next: ["التالي", "Weiter", "Next"],
  previous: ["السابق", "Zurück", "Previous"],
  // Flow
  back: ["رجوع", "Zurück", "Back"],
  tabDate: ["الباقة والموعد", "Paket und Termin", "Package and date"],
  tabPackage: ["الباقة", "Paket", "Package"],
  tabScope: ["المواصفات", "Anforderungen", "Requirements"],
  tabTime: ["الموعد", "Termin", "Time"],
  tabPay: ["الدفع", "Zahlung", "Payment"],
  tabDetails: ["بياناتك", "Deine Daten", "Your details"],
  choosePackage: ["اختر باقتك", "Paket wählen", "Choose your package"],
  chooseProject: ["ما الأقرب إلى مشروعك؟", "Was kommt deinem Projekt am nächsten?", "Which comes closest to your project?"],
  chooseShoot: ["اختر موعد التصوير", "Drehtermin wählen", "Choose your shoot date"],
  chooseStudio: ["اختر وقت الاستوديو", "Studiozeit wählen", "Choose your studio time"],
  chooseCall: ["اختر موعد المكالمة", "Termin für das Gespräch", "Choose a time for the call"],
  morning: ["قبل الظهر", "Vormittag", "Morning"],
  afternoon: ["بعد الظهر", "Nachmittag", "Afternoon"],
  evening: ["المساء", "Abend", "Evening"],
  freeTimes: ["{n} أوقات متاحة", "{n} freie Zeiten", "{n} free times"],
  berlinTime: ["بتوقيت برلين", "Berliner Zeit", "Berlin time"],
  extras: ["هل تريد إضافة شيء؟", "Möchtest du etwas ergänzen?", "Anything to add?"],
  today: ["المطلوب اليوم", "Heute zu zahlen", "Due today"],
  total: ["المجموع", "Gesamt", "Total"],
  netLine: ["السعر قبل الضريبة", "Nettopreis", "Net price"],
  vatLine: ["ضريبة {rate}%", "MwSt. {rate} %", "VAT {rate}%"],
  rest: ["الباقي بعد التنفيذ", "Rest nach der Leistung", "Remaining, after delivery"],
  thenMonthly: ["ثم {price} كل شهر إلى أن تلغي الاشتراك.", "Danach {price} jeden Monat, bis du kündigst.", "Then {price} every month until you cancel."],
  minTerm: ["أقل مدة: {term}.", "Mindestlaufzeit: {term}.", "Minimum term: {term}."],
  // A fixed number of payments: nobody has to cancel, and nobody can be charged longer than said here.
  fixedTerm: ["المدة ثابتة: {term}. تدفع {price} كل شهر، أي {payments}. بعدها ينتهي الاشتراك تلقائيًا.", "Feste Laufzeit: {term}. Du zahlst {price} pro Monat, insgesamt {payments}. Danach endet das Abo von selbst.", "Fixed term: {term}. You pay {price} a month, {payments} in total. Then the subscription ends by itself."],
  fixedShort: ["المدة {term}، بدفعة كل شهر، ثم ينتهي تلقائيًا", "Laufzeit {term}, eine Zahlung pro Monat, endet von selbst", "{term}, one payment a month, ends by itself"],
  cancelNotice: ["الإلغاء ممكن حتى {days} قبل نهاية الشهر المدفوع.", "Kündigung bis {days} vor Ende des bezahlten Monats.", "Cancel up to {days} before the end of the paid month."],
  oneQuestion: ["سؤال واحد قبل أن نكمل", "Noch eine Frage", "One question first"],
  rolesOurs: ["علينا", "Das machen wir", "What we do"],
  rolesYours: ["عليك", "Das machst du", "What you do"],
  hostTitle: ["تتحدث مع أنس مباشرة", "Du sprichst direkt mit Anas", "You talk to Anas directly"],
  hostText: ["بعد إرسال طلبك تختار موعد مكالمة مجانية. يشرح لك أنس كل التفاصيل ويجيب عن أسئلتك قبل أن تدفع أي مبلغ.", "Nach deiner Anfrage wählst du einen Termin für ein kostenloses Gespräch. Anas erklärt dir alles und beantwortet deine Fragen, bevor du etwas bezahlst.", "After your request you pick a time for a free call. Anas explains everything and answers your questions before you pay anything."],
  // The same two sentences once the package is paid online: the call follows the payment, a question before it has its own link.
  hostTextPay: ["بعد الدفع مباشرة تختار موعد مكالمتك مع أنس. يشرح لك كل التفاصيل ويجيب عن أسئلتك. وإن كان لديك سؤال قبل الطلب، احجز استشارة مجانية أولًا.", "Direkt nach der Zahlung wählst du deinen Termin mit Anas. Er erklärt dir alles und beantwortet deine Fragen. Du möchtest vorher etwas klären? Dann buche zuerst ein kostenloses Gespräch.", "Right after the payment you pick a time with Anas. He explains everything and answers your questions. Something to clear up first? Book a free call before you order."],
  hostShortPay: ["بعد الدفع تختار موعد مكالمتك مع أنس.", "Nach der Zahlung wählst du deinen Termin mit Anas.", "After the payment you pick a time with Anas."],
  hostShort: ["بعد طلبك تتحدث مع أنس في مكالمة مجانية، قبل أن تدفع أي مبلغ.", "Nach der Anfrage sprichst du kostenlos mit Anas, bevor du etwas bezahlst.", "After your request you talk to Anas for free, before you pay anything."],
  notInTotal: ["ليست ضمن هذا المجموع. نتفق عليها في المكالمة.", "Nicht in dieser Summe. Wir besprechen das im Gespräch.", "Not part of this total. We agree on it in the call."],
  hostNext: ["أقرب موعد متاح", "Nächster freier Termin", "Next free time"],
  askFirst: ["لديك سؤال قبل الطلب؟", "Noch eine Frage vorab?", "A question before you order?"],
  callNext: ["بعد الإرسال مباشرة تختار موعد مكالمتك المجانية مع أنس.", "Direkt nach dem Senden wählst du deinen Termin für das kostenlose Gespräch mit Anas.", "Right after sending you pick a time for your free call with Anas."],
  callTitle: ["اختر موعد مكالمتك مع أنس", "Wähle deinen Termin mit Anas", "Pick your time with Anas"],
  callText: ["مكالمة مجانية يشرح لك فيها كل التفاصيل ويجيب عن أسئلتك.", "Ein kostenloses Gespräch: Anas erklärt dir alles und beantwortet deine Fragen.", "A free call: Anas explains everything and answers your questions."],
  callDone: ["موعد مكالمتك مع أنس مؤكد:", "Dein Gespräch mit Anas steht:", "Your call with Anas is booked:"],
  callAsked: ["وصلنا الموعد الذي اخترته وسنؤكده لك:", "Dein Wunschtermin ist da, wir bestätigen ihn:", "We have the time you picked and will confirm it:"],
  callManage: ["عرض الموعد أو تعديله", "Termin ansehen oder ändern", "View or change the appointment"],
  oCALLtext: ["بقيت خطوة واحدة: اختر موعد مكالمتك المجانية مع أنس. لا يوجد أي مبلغ للدفع الآن.", "Ein Schritt fehlt noch: Wähle deinen Termin für das kostenlose Gespräch mit Anas. Jetzt ist nichts zu bezahlen.", "One step left: pick a time for your free call with Anas. There is nothing to pay now."],
  oCALLEDtext: ["نراجع طلبك، ونتحدث عن كل التفاصيل في المكالمة. لا يوجد أي مبلغ للدفع الآن.", "Wir prüfen deine Anfrage und besprechen alles im Gespräch. Jetzt ist nichts zu bezahlen.", "We review your request and go through everything on the call. There is nothing to pay now."],
  unsure: ["لست متأكدًا مما يناسبك؟", "Unsicher, was zu dir passt?", "Not sure what fits?"],
  talkFree: ["احجز استشارة مجانية", "Kostenlos beraten lassen", "Book a free call"],
  yourTime: ["موعدك", "Dein Termin", "Your time"],
  toPay: ["متابعة للدفع", "Weiter zur Zahlung", "Continue to payment"],
  toDetails: ["متابعة", "Weiter", "Continue to your details"],
  payNow: ["ادفع {price}", "{price} bezahlen", "Pay {price}"],
  bookFree: ["تأكيد الموعد", "Termin bestätigen", "Confirm the appointment"],
  sendRequest: ["إرسال طلب الموعد", "Termin anfragen", "Request this date"],
  sendQuote: ["اطلب عرض السعر", "Angebot anfragen", "Request the quote"],
  stripe: ["دفع آمن عبر Stripe", "Sichere Zahlung über Stripe", "Secure payment with Stripe"],
  requestHint: ["نؤكد لك الموعد والسعر أولًا، ثم تدفع. لا يُخصم شيء الآن.", "Wir bestätigen Termin und Preis, erst danach zahlst du. Jetzt wird nichts abgebucht.", "We confirm the date and price first, then you pay. Nothing is charged now."],
  orderHint: ["نؤكد لك الطلب والسعر أولًا، ثم تدفع. لا يُخصم شيء الآن.", "Wir bestätigen Auftrag und Preis, erst danach zahlst du. Jetzt wird nichts abgebucht.", "We confirm the order and price first, then you pay. Nothing is charged now."],
  quoteHint: ["هذا سعر تقديري. نرسل لك عرضًا مكتوبًا، ولا تدفع شيئًا قبل موافقتك.", "Das ist eine Schätzung. Du bekommst ein schriftliches Angebot und zahlst erst nach deiner Zusage.", "This is an estimate. You get a written quote and pay nothing until you accept it."],
  freeHint: ["مجانًا ودون التزام.", "Kostenlos und unverbindlich.", "Free, with no obligation."],
  loadingTimes: ["نحمّل المواعيد المتاحة…", "Freie Zeiten werden geladen", "Loading available times"],
  noTimes: ["لا توجد مواعيد متاحة في هذا الشهر.", "In diesem Monat ist nichts mehr frei.", "Nothing is free this month."],
  nearest: ["أقرب المواعيد المتاحة", "Nächste freie Termine", "Next available times"],
  jumped: ["هذا الشهر مكتمل. هذه أقرب المواعيد.", "Dieser Monat ist ausgebucht. Das sind die nächsten Termine.", "This month is full. These are the next dates."],
  timesFailed: ["تعذّر تحميل المواعيد.", "Die Zeiten konnten nicht geladen werden.", "We could not load the times."],
  retry: ["حاول مرة أخرى", "Erneut versuchen", "Try again"],
  noFit: ["لا يناسبك أي موعد؟", "Kein Termin passt?", "No time suits you?"],
  callback: ["اطلب أن نتصل بك", "Rückruf anfragen", "Ask for a call back"],
  callbackTitle: ["نتصل بك ونجد موعدًا مناسبًا", "Wir rufen an und finden einen Termin", "We call you and find a date"],
  callbackSend: ["إرسال الطلب", "Anfrage senden", "Send request"],
  callbackDone: ["تلقّينا طلبك. سنتواصل معك لنجد موعدًا.", "Deine Anfrage ist da. Wir melden uns, um einen Termin zu finden.", "We have your request and will get in touch to find a date."],
  prevMonth: ["الشهر السابق", "Voriger Monat", "Previous month"],
  nextMonth: ["الشهر التالي", "Nächster Monat", "Next month"],
  timeGone: ["هذا الموعد لم يعد متاحًا. اختر وقتًا آخر.", "Diese Zeit ist nicht mehr frei. Bitte wähle eine andere.", "That time is no longer free. Please choose another."],
  timeDropped: ["الوقت الذي اخترته لا يكفي لهذا الاختيار. اختر وقتًا آخر.", "Deine Zeit reicht für diese Auswahl nicht. Bitte wähle eine andere.", "The time you picked is too short for this choice. Please choose another."],
  pickPackage: ["اختر باقة للمتابعة.", "Bitte wähle ein Paket.", "Please choose a package."],
  pickTime: ["اختر اليوم والوقت للمتابعة.", "Bitte wähle Tag und Uhrzeit.", "Please choose a day and time."],
  pickScope: ["أجب عن هذا السؤال للمتابعة.", "Bitte beantworte diese Frage.", "Please answer this question."],
  multiple: ["يمكنك اختيار أكثر من إجابة", "Mehrere Antworten möglich", "Choose as many as apply"],
  linkGone: ["الباقة التي في الرابط لم تعد متاحة. هذه الباقات المتاحة حاليًا.", "Das Paket aus dem Link gibt es nicht mehr. Das sind die aktuellen Pakete.", "The package in your link is no longer available. These are the current ones."],
  noMonthly: ["لا يوجد اشتراك شهري لهذه الخدمة حاليًا. الأسعار لمرة واحدة.", "Für diese Leistung gibt es derzeit kein Monatspaket. Die Preise gelten einmalig.", "There is no monthly plan for this service right now. Prices are one-off."],
  // Booking in four steps
  stepPackage: ["الباقة", "Paket", "Package"],
  stepTime: ["الموعد", "Termin", "Date"],
  stepDetails: ["بياناتك", "Deine Daten", "Your details"],
  stepReview: ["المراجعة", "Prüfen", "Review"],
  stepOf: ["الخطوة {n} من {m}", "Schritt {n} von {m}", "Step {n} of {m}"],
  bookingSteps: ["خطوات الحجز", "Schritte der Buchung", "Booking steps"],
  toTime: ["اختر الموعد", "Termin wählen", "Choose a date"],
  toReview: ["راجع تفاصيل الحجز", "Angaben prüfen", "Review your request"],
  reviewTitle: ["راجع تفاصيل طلبك قبل الإرسال", "Ein letzter Blick, bevor du anfragst", "One last look before you send it"],
  notHeld: ["لا يُحجز الموعد إلا بعد أن نؤكده لك.", "Der Termin ist erst reserviert, wenn wir ihn bestätigt haben.", "The time is only reserved once we have confirmed it."],
  compare: ["الباقات في نظرة واحدة", "Die Pakete im Überblick", "The packages at a glance"],
  yourPrice: ["السعر", "Preis", "Price"],
  reviewTitlePay: ["راجع طلبك قبل الدفع", "Prüfe deine Angaben vor der Zahlung", "Check everything before you pay"],
  contactData: ["بيانات التواصل", "Kontaktdaten", "Contact details"],
  after: ["ماذا يحدث بعد إرسال الطلب؟", "Wie geht es nach der Anfrage weiter?", "What happens after you send it?"],
  after1: ["نراجع الموعد ونؤكده لك بالبريد الإلكتروني. حتى ذلك الحين هو طلب وليس حجزًا مؤكدًا.", "Wir prüfen den Termin und bestätigen ihn per E-Mail. Bis dahin ist es eine Anfrage, keine feste Buchung.", "We check the date and confirm it by email. Until then it is a request, not a fixed booking."],
  after2: ["الدفع بعد التأكيد. لا يُخصم شيء الآن.", "Bezahlt wird erst nach der Bestätigung. Jetzt wird nichts abgebucht.", "You pay after the confirmation. Nothing is charged now."],
  after4: ["تعرض هذه الصفحة حالة طلبك دائمًا. احفظ الرابط.", "Diese Seite zeigt immer den aktuellen Stand. Speichere den Link.", "This page always shows the current status. Save the link."],
  offerLate: ["انتهت مدة العرض قبل تأكيد الموعد. سنتفق معك على السعر قبل تثبيت أي شيء.", "Die Angebotsfrist ist vorbei, bevor der Termin bestätigt wurde. Wir klären den Preis mit dir, bevor etwas fest ist.", "The offer ended before the date was confirmed. We will agree the price with you before anything is fixed."],
  promoBy: ["يسري العرض إذا أكّدنا موعدك حتى {date}", "Gilt, wenn wir deinen Termin bis {date} bestätigen", "Get your date confirmed by {date}"],
  privacyDoc: ["سياسة الخصوصية", "Datenschutzerklärung", "privacy policy (German)"],
  after3: ["يصلك رابط خاص ترى فيه حالة طلبك.", "Du bekommst einen persönlichen Link, auf dem du den Stand der Anfrage siehst.", "You get a personal link that shows the status of your request."],
  summary: ["طلبك", "Deine Auswahl", "Your choice"],
  showSummary: ["تفاصيل السعر", "Preis und Details", "Price and details"],
  packageHas: ["ماذا تشمل الباقة؟", "Was ist im Paket enthalten?", "What is in the package?"],
  save: ["وفّر {amount}", "Du sparst {amount}", "Save {amount}"],
  offerPrice: ["سعر العرض", "Aktionspreis", "Offer price"],
  offerBadge: ["عرض", "Aktion", "Offer"],
  confirmBy: ["يسري سعر العرض إذا أكّدنا لك موعد التصوير حتى {date} بتوقيت برلين. إرسال الطلب وحده لا يحجز الموعد ولا يثبّت السعر.", "Der Angebotspreis gilt, wenn wir deinen Termin bis einschließlich {date} (Berliner Zeit) bestätigen. Deine Anfrage allein sichert weder den Termin noch den Preis.", "The price applies if the date is confirmed by {date}. A request alone does not secure it."],
  saleUntil: ["سعر العرض حتى {date}.", "Aktionspreis bis {date}.", "Offer price until {date}."],
  offerOver: ["انتهى العرض للتو. هذا هو السعر الحالي.", "Die Aktion ist gerade zu Ende gegangen. Das ist der aktuelle Preis.", "The offer has just ended. This is the current price."],
  noTimePicked: ["لم تختر موعدًا بعد", "Noch kein Termin gewählt", "No date chosen yet"],
  moreTimes: ["كل المواعيد", "Alle Termine", "All dates"],
  videoMany: ["{n} فيديوهات", "{n} Videos", "{n} videos"],
  details: ["التفاصيل", "Details", "Details"],
  compareAll: ["كل الباقات", "Alle Pakete", "All packages"],
  restored: ["أكملنا من حيث توقفت.", "Wir machen dort weiter, wo du warst.", "We continue where you left off."],
  // Form
  name: ["الاسم الكامل", "Vor- und Nachname", "Full name"],
  email: ["البريد الإلكتروني", "E-Mail", "Email"],
  emailHint: ["نرسل التأكيد إلى هذا العنوان.", "Hierhin schicken wir die Bestätigung.", "We send the confirmation here."],
  phone: ["رقم الهاتف", "Telefon", "Phone"],
  optional: ["اختياري", "optional", "optional"],
  company: ["اسم الشركة", "Firma", "Company"],
  address: ["عنوان التصوير", "Adresse des Drehorts", "Address of the shoot"],
  note: ["ما الذي يجب أن نعرفه؟", "Was sollten wir wissen?", "Anything we should know?"],
  topic: ["عمّ تريد أن نتحدث؟", "Worum geht es?", "What is it about?"],
  business: ["شركة", "Firma", "Business"],
  consumer: ["فرد", "Privat", "Private"],
  buyer: ["تحجز بصفتك", "Du buchst als", "You are booking as"],
  meetingHow: ["كيف تفضّل أن نتحدث؟", "Wie möchtest du sprechen?", "How shall we talk?"],
  meet: ["Google Meet", "Google Meet", "Google Meet"],
  byPhone: ["اتصال هاتفي", "Telefon", "Phone call"],
  legal: ["أوافق على", "Ich akzeptiere die", "I accept the"],
  legalAnd: ["وقرأت", "und habe die", "and have read the"],
  legalEnd: ["", "gelesen", ""],
  yourOrder: ["طلبك", "Deine Auswahl", "Your choice"],
  change: ["تعديل", "Ändern", "Change"],
  eName: ["اكتب اسمك.", "Bitte gib deinen Namen ein.", "Please enter your name."],
  eEmail: ["اكتب بريدًا إلكترونيًا صحيحًا، مثل name@firma.de.", "Bitte gib eine gültige E-Mail ein, z. B. name@firma.de.", "Please enter a valid email, e.g. name@company.com."],
  ePhone: ["اكتب رقمًا يمكننا الاتصال به.", "Bitte gib eine Telefonnummer ein.", "Please enter a phone number."],
  eAddress: ["اكتب عنوان مكان التصوير.", "Bitte gib den Drehort an.", "Please enter where we shoot."],
  eLegal: ["يجب الموافقة على الشروط للمتابعة.", "Bitte akzeptiere die AGB.", "Please accept the terms."],
  eFailed: ["لم تنجح العملية. بياناتك ما زالت محفوظة، حاول مرة أخرى.", "Das hat nicht geklappt. Deine Angaben sind noch da, bitte versuche es erneut.", "That did not work. Your details are still here, please try again."],
  ePrice: ["تغيّر السعر للتو. راجع السعر الجديد وتابع إذا كان يناسبك.", "Der Preis hat sich gerade geändert. Bitte prüfe ihn noch einmal.", "The price has just changed. Please check it again."],
  ePayments: ["الدفع الإلكتروني غير متاح حاليًا. لم يُخصم أي مبلغ. حاول مرة أخرى بعد قليل أو راسلنا.", "Online-Zahlung ist gerade nicht möglich. Es wurde nichts abgebucht. Versuch es gleich noch einmal oder schreib uns.", "Online payment is not available right now. Nothing was charged. Please try again in a moment or write to us."],
  eLimit: ["محاولات كثيرة متتالية. انتظر بضع دقائق ثم حاول.", "Zu viele Versuche. Bitte warte ein paar Minuten.", "Too many attempts. Please wait a few minutes."],
  sending: ["نرسل طلبك…", "Deine Anfrage wird gesendet …", "One moment"],
  previewNote: ["معاينة: هذه الصفحة غير منشورة، وأي حجز هنا تجريبي.", "Vorschau: nicht veröffentlicht, Buchungen hier sind Tests.", "Preview: not published, bookings here are tests."],
  testDone: ["نجح الحجز التجريبي. لم يُرسل شيء ولم يُدفع شيء.", "Testbuchung hat funktioniert. Es wurde nichts verschickt oder bezahlt.", "The test booking worked. Nothing was sent or charged."],
  // Personal pages
  yourBooking: ["موعدك", "Dein Termin", "Your appointment"],
  yourOrderPage: ["طلبك", "Deine Bestellung", "Your order"],
  reference: ["رقم المرجع", "Nummer", "Reference"],
  when: ["الموعد", "Wann", "When"],
  where: ["المكان", "Wo", "Where"],
  atStudio: ["استوديو نتويتشر، {address}", "Netwitcher Studio, {address}", "Netwitcher studio, {address}"],
  atCustomer: ["في موقعك ببرلين", "Bei dir in Berlin", "At your location"],
  online: ["عبر Google Meet", "Online mit Google Meet", "Online with Google Meet"],
  phoneCall: ["نتصل بك على رقمك", "Wir rufen dich an", "We call you"],
  joinMeet: ["افتح Google Meet", "Google Meet öffnen", "Open Google Meet"],
  linkGoneTitle: ["هذا الرابط لم يعد صالحًا", "Dieser Link ist nicht mehr gültig", "This link no longer works"],
  linkGoneText: ["ربما انتهت مدته. راسلنا لنساعدك.", "Er ist vielleicht abgelaufen. Schreib uns, wir helfen gern.", "It may have expired. Write to us and we will help."],
  sCONFIRMED: ["تم تأكيد حجزك", "Dein Termin ist bestätigt", "Your appointment is confirmed"],
  sCONFIRMEDtext: ["احفظ هذه الصفحة، ففيها كل تفاصيل موعدك. وتصلك أيضًا بالبريد الإلكتروني.", "Speichere diese Seite: Hier stehen alle Details zu deinem Termin. Sie kommen auch per E-Mail.", "Save this page: it has all the details of your appointment. They also arrive by email."],
  sHELD: ["موعدك محجوز مؤقتًا", "Deine Zeit ist kurz reserviert", "Your time is held for a moment"],
  sHELDtext: ["أتمم الدفع لتأكيد الموعد. من دون دفع يُلغى الحجز المؤقت تلقائيًا.", "Schließe die Zahlung ab, damit der Termin fest ist. Ohne Zahlung wird die Zeit wieder frei.", "Complete the payment to confirm it. Without payment the time is released."],
  sCHECK: ["نتحقق من الدفع الآن", "Wir prüfen deine Zahlung", "Checking your payment"],
  sCHECKtext: ["لا تُعد الدفع. يستغرق ذلك عادةً ثوانيَ، ويصلك التأكيد بالبريد الإلكتروني.", "Bitte nicht noch einmal zahlen. Das dauert meist nur Sekunden, die Bestätigung kommt per E-Mail.", "This usually takes seconds. You can leave this page, the confirmation comes by email."],
  sREQUEST: ["تلقّينا طلبك وهو قيد المراجعة", "Danke, deine Anfrage ist bei uns", "Thank you, we have your request"],
  sREQUESTtext: ["نراجع الموعد ونرد عليك بالبريد الإلكتروني. الموعد غير مؤكد بعد.", "Wir prüfen den Termin und melden uns per E-Mail. Er ist noch nicht bestätigt.", "We will check the date and get back to you by email. It is not confirmed yet."],
  sCANCELLED: ["أُلغي الموعد", "Der Termin ist storniert", "The appointment is cancelled"],
  sCANCELLEDtext: ["يمكنك حجز موعد جديد في أي وقت.", "Du kannst jederzeit einen neuen Termin buchen.", "You can book a new time whenever you like."],
  sCOMPLETED: ["انتهى الموعد", "Der Termin ist vorbei", "The appointment is over"],
  sCOMPLETEDtext: ["شكرًا لوقتك.", "Danke für deine Zeit.", "Thank you for your time."],
  move: ["تغيير الموعد", "Termin verschieben", "Change the time"],
  moveTo: ["تأكيد الموعد الجديد", "Neuen Termin bestätigen", "Confirm the new time"],
  moved: ["تم تغيير الموعد.", "Der Termin ist verschoben.", "The appointment has been moved."],
  cancel: ["إلغاء الموعد", "Termin absagen", "Cancel the appointment"],
  cancelSure: ["هل تريد إلغاء الموعد فعلًا؟", "Möchtest du den Termin wirklich absagen?", "Do you really want to cancel?"],
  cancelYes: ["نعم، ألغِه", "Ja, absagen", "Yes, cancel it"],
  keep: ["لا، أبقِه", "Nein, behalten", "No, keep it"],
  changeUntil: ["يمكنك التغيير أو الإلغاء حتى {n} ساعة قبل الموعد.", "Ändern oder absagen kannst du bis {n} Stunden vorher.", "You can change or cancel up to {n} hours before."],
  changeAsk: ["تريد تغيير الموعد أو إلغاءه؟ تواصل معنا.", "Du möchtest verschieben oder absagen? Melde dich bei uns.", "Need to move or cancel? Please contact us."],
  tooLate: ["الموعد قريب جدًا لتغييره من هنا. تواصل معنا مباشرة.", "Für eine Änderung ist es hier zu spät. Bitte melde dich direkt.", "It is too late to change this here. Please contact us."],
  oPENDING: ["الدفع لم يكتمل بعد", "Zahlung noch offen", "Payment is still open"],
  oPENDINGtext: ["طلبك محفوظ. نبدأ العمل بعد الدفع.", "Deine Bestellung ist gespeichert. Nach der Zahlung fangen wir an.", "Your order is saved. We start after payment."],
  oPAID: ["استلمنا الدفع، شكرًا", "Zahlung erhalten, vielen Dank", "Payment received, thank you"],
  oPAIDtext: ["بقيت خطوة واحدة: زوّدنا بالمعلومات لنبدأ.", "Noch ein Schritt: Gib uns die Angaben, damit wir starten können.", "One step left: give us the details so we can start."],
  oREADYtext: ["لدينا كل ما نحتاجه. سنتواصل معك بالخطوة التالية.", "Wir haben alles, was wir brauchen, und melden uns mit dem nächsten Schritt.", "We have everything we need and will contact you with the next step."],
  oQUOTE: ["تلقّينا طلبك", "Deine Anfrage ist da", "We have your request"],
  oQUOTEtext: ["نراجع المواصفات ونرسل لك عرضًا مكتوبًا بالبريد الإلكتروني. وإن أحببت نتحدث قبل ذلك في مكالمة مجانية.", "Wir prüfen die Angaben und schicken dir ein schriftliches Angebot. Gern sprechen wir vorher kurz.", "We check the details and email you a written quote. If you like, we can talk first."],
  oOFFER: ["عرض السعر جاهز", "Dein Angebot ist da", "Your quote is ready"],
  oOFFERtext: ["اطّلع عليه، وإن ناسبك فوافق عليه من هنا.", "Sieh es dir an und nimm es hier an, wenn es passt.", "Take a look and accept it here if it suits you."],
  oACCEPTED: ["وافقت على العرض", "Du hast das Angebot angenommen", "You accepted the quote"],
  oDECLINED: ["رفضت العرض", "Du hast das Angebot abgelehnt", "You declined the quote"],
  oDECLINEDtext: ["إن أردت تعديله فراسلنا.", "Wenn wir es anpassen sollen, schreib uns.", "If you would like us to adjust it, write to us."],
  oCLOSED: ["الطلب مغلق", "Die Bestellung ist geschlossen", "This order is closed"],
  accept: ["أوافق على العرض", "Angebot annehmen", "Accept the quote"],
  decline: ["لا يناسبني", "Ablehnen", "Decline"],
  validUntil: ["صالح حتى {date}", "Gültig bis {date}", "Valid until {date}"],
  bookCall: ["احجز مكالمة مجانية", "Kostenloses Gespräch buchen", "Book a free call"],
  intakeTitle: ["المعلومات اللازمة للبدء", "Angaben zum Start", "Details to get started"],
  intakeSave: ["حفظ والمتابعة لاحقًا", "Speichern und später weitermachen", "Save and continue later"],
  intakeDone: ["إرسال", "Absenden", "Send"],
  intakeSaved: ["تم الحفظ.", "Gespeichert.", "Saved."],
  intakeMissing: ["بعض الحقول المطلوبة ناقصة.", "Es fehlen noch Pflichtangaben.", "Some required details are missing."],
  files: ["الملفات", "Dateien", "Files"],
  filesHint: ["صور أو فيديو أو PDF أو ZIP، حتى 20 ميغابايت للملف. للملفات الأكبر أضف رابط Drive خاصًا في الأعلى.", "Bilder, Videos, PDF oder ZIP bis 20 MB pro Datei. Für Größeres gib oben einen privaten Drive-Link an.", "Images, video, PDF or ZIP up to 20 MB each. For larger files, add a private Drive link above."],
  addFile: ["إضافة ملف", "Datei hinzufügen", "Add a file"],
  uploading: ["جارٍ الرفع", "Wird hochgeladen", "Uploading"],
  fileBad: ["لم يُقبل هذا الملف. تحقق من النوع والحجم.", "Diese Datei geht nicht. Bitte prüfe Typ und Größe.", "That file was not accepted. Please check its type and size."],
  credits: ["رصيدك لهذا الشهر", "Dein Guthaben in diesem Monat", "Your balance this month"],
  creditLine: ["بقي {left} من {total}", "{left} von {total} übrig", "{left} of {total} left"],
  renews: ["يتجدد في {date}", "Verlängert sich am {date}", "Renews on {date}"],
  ends: ["ينتهي في {date}", "Endet am {date}", "Ends on {date}"],
  subPaid: ["تم دفع {paid} من {payments}", "{paid} von {payments} bezahlt", "{paid} of {payments} paid"],
  subNext: ["الدفعة القادمة في {date}", "Nächste Zahlung am {date}", "Next payment on {date}"],
  subFixed: ["المدة ثابتة: {term}. بعدها ينتهي الاشتراك تلقائيًا، ولا داعي للإلغاء. لأي سؤال راسلنا.", "Feste Laufzeit: {term}. Danach endet das Abo von selbst, du musst nicht kündigen. Bei Fragen schreib uns.", "Fixed term: {term}. Then the subscription ends by itself, no need to cancel. Questions? Write to us."],
  subCancel: ["للإلغاء أو الإيقاف المؤقت راسلنا.", "Zum Kündigen oder Pausieren schreib uns.", "To cancel or pause, write to us."],
  shootTitle: ["احجز موعد التصوير المشمول", "Enthaltenen Dreh buchen", "Book your included shoot"],
  shootBook: ["تأكيد موعد التصوير", "Drehtermin bestätigen", "Confirm the shoot"],
  shootDone: ["موعد التصوير مؤكد:", "Dein Drehtermin steht:", "Your shoot is booked:"],
  videos: ["فيديوهات", "Videos", "videos"], shoots: ["جلسات تصوير", "Drehs", "shoots"], designs: ["تصاميم", "Designs", "designs"], posts: ["منشورات", "Beiträge", "posts"], products: ["منتجات", "Produkte", "products"],
  // Consent
  place: ["أين تفضّل التصوير؟", "Wo möchtest du drehen?", "Where should we shoot?"],
  placeSTUDIO: ["في الاستوديو", "Im Studio", "In studio"],
  placeCUSTOMER_SITE: ["في موقعك ببرلين", "Bei dir in Berlin", "At your location"],
  placeONLINE: ["عبر الإنترنت", "Online", "Online"],
  placeChanged: ["غيّرت المكان، فتغيّر السعر والمواعيد. اختر موعدًا جديدًا.", "Der Ort ist neu, damit auch Preis und Termine. Bitte wähle eine neue Zeit.", "The place changed, and so did price and times. Please choose a new time."],
  placeMoved: ["تغيّر مكان هذا العرض. راجع السعر والموعد من جديد.", "Der Ort dieses Angebots hat sich geändert. Bitte prüfe Preis und Termin.", "The place of this offer has changed. Please check price and time again."],
  budgetTitle: ["بالميزانية نفسها", "Gleiches Budget", "Same budget"],
  budgetText: ["السعر نفسه، وتختلف الكمية حسب المكان.", "Gleicher Preis, der Umfang hängt vom Ort ab.", "Same price, the scope depends on the place."],
  pieces: ["{n} فيديو", "{n} Videos", "{n} videos"],
  campaignEnded: ["انتهى عرض «{label}». هذه الأسعار الحالية.", "Das Angebot „{label}“ ist beendet. Das sind die aktuellen Preise.", "The offer “{label}” has ended. These are the current prices."],
  campaignUntil: ["العرض حتى {date}", "Angebot bis {date}", "Offer until {date}"],
  campRequest: ["اطلب موعد تصوير", "Drehtermin anfragen", "Request a shoot"],
  campPay: ["اختر موعد التصوير", "Drehtermin wählen", "Book and pay"],
  campFree: ["احجز استشارة مجانية", "Kostenlose Beratung buchen", "Book a free call"],
  campAsk: ["اطلب عرض سعر", "Angebot anfragen", "Request a quote"],
  campBuy: ["اطلب وادفع", "Bestellen und bezahlen", "Order and pay"],
  campNext: ["الخطوة التالية:", "Nächster Schritt:", "Next step:"],
  campRequestNext: ["اختر اليوم والوقت وأرسل طلبك. نؤكد لك الموعد، ولا يُدفع شيء الآن.", "Tag und Uhrzeit wählen und Anfrage senden. Wir bestätigen den Termin, jetzt wird nichts bezahlt.", "Choose a day and time and send your request. We confirm the shoot, nothing is paid now."],
  campPayNext: ["اختر موعدك وادفع عبر الإنترنت. نؤكد حجزك تلقائيًا بعد نجاح الدفع.", "Wähle deinen Termin und bezahle online. Sobald die Zahlung erfolgreich ist, bestätigen wir deine Buchung automatisch.", "Choose a day and time and pay online."],
  campFreeNext: ["اختر اليوم والوقت. المكالمة مجانية.", "Tag und Uhrzeit wählen. Das Gespräch kostet nichts.", "Choose a day and time. The call costs nothing."],
  campAskNext: ["أخبرنا بما تحتاجه ونرسل لك عرض سعر.", "Sag uns, was du brauchst. Du bekommst ein Angebot.", "Tell us what you need and we send you a quote."],
  campBuyNext: ["اختر الباقة وادفع عبر الإنترنت، ثم نطلب منك التفاصيل.", "Paket wählen und online bezahlen, danach fragen wir die Details ab.", "Choose a package and pay online, then we ask for the details."],
  campOver: ["انتهى عرض «{label}». راسلنا لنخبرك بالمتاح حاليًا.", "Das Angebot „{label}“ ist beendet. Schreib uns, was gerade möglich ist.", "The offer “{label}” has ended. Message us to see what is available now."],
  campNone: ["هذا العرض غير متاح حاليًا. راسلنا لنساعدك.", "Dieses Angebot ist gerade nicht verfügbar. Schreib uns.", "This offer is not available right now. Message us."],
  campOften: ["كم مرة؟", "Wie oft?", "How often?"],
  nextFree: ["أقرب المواعيد المتاحة", "Nächste freie Termine", "Next free times"],
  shootLength: ["المدة: {d}", "Dauer: {d}", "Length: {d}"],
  zone: ["التوقيت", "Zeitzone", "Time zone"],
  zoneMine: ["توقيتي: {z}", "Meine Zeit: {z}", "My time: {z}"],
  zoneIn: ["بتوقيت {z}", "Zeit in {z}", "{z} time"],
  zoneBerlin: ["في برلين: {t}", "In Berlin: {t}", "In Berlin: {t}"],
  consentTitle: ["هل تسمح لنا بقياس الإعلانات؟", "Dürfen wir Werbung messen?", "May we measure our ads?"],
  consentText: ["بموافقتك نستخدم {tools} لنعرف أي إعلان أوصلك إلينا. ومن دونها يعمل الموقع كما هو.", "Mit deinem Ja nutzen wir {tools}, um zu sehen, welche Anzeige wirkt. Ohne Ja funktioniert alles genauso.", "With your OK we use {tools} to see which ad brought you here. Without it everything works the same."],
  consentYes: ["أوافق", "Zustimmen", "Agree"],
  consentNo: ["لا، شكرًا", "Ablehnen", "Decline"],
  consentNow: ["اختيارك الحالي: {state}", "Deine Wahl: {state}", "Your choice: {state}"],
  consentOn: ["مسموح", "erlaubt", "allowed"],
  consentOff: ["غير مسموح", "nicht erlaubt", "not allowed"],
  unavailable: ["الصفحة غير متاحة حاليًا", "Diese Seite ist gerade nicht erreichbar", "This page is not available right now"],
  unavailableText: ["حاول بعد قليل، أو راسلنا على واتساب لنساعدك.", "Bitte versuche es gleich noch einmal oder schreib uns per WhatsApp.", "Please try again shortly, or message us on WhatsApp."],
  notFound: ["لم نجد هذه الصفحة", "Diese Seite gibt es nicht", "We could not find that page"],
  grossIncl: ["شامل ضريبة {rate}%", "inkl. {rate} % MwSt.", "incl. {rate}% VAT"],
  netBeside: ["{net} قبل الضريبة", "{net} netto", "{net} net"],
  valueLabel: ["قيمة الخدمات المنفردة", "Wert der Einzelleistungen", "Value of the individual services"],
  billing: ["عنوان الفاتورة", "Rechnungsadresse", "Billing address"],
  billSame: ["عنوان الفاتورة هو عنوان التصوير", "Rechnungsadresse ist die Drehadresse", "Billing address is the shoot address"],
  billSameShort: ["نفس عنوان التصوير", "Wie die Drehadresse", "Same as the shoot address"],
  billHint: ["يظهر هذا العنوان في فاتورتك.", "Diese Adresse steht auf deiner Rechnung.", "This address goes on your invoice."],
  country: ["الدولة", "Land", "Country"],
  eCountry: ["اكتب اسم الدولة.", "Bitte gib das Land an.", "Please enter the country."],
  eBilling: ["راجع عنوان الفاتورة من فضلك.", "Bitte prüfe die Rechnungsadresse.", "Please check the billing address."],
  sEXPIRED: ["انتهت مدة الحجز المؤقت", "Die Reservierung ist abgelaufen", "The hold has run out"],
  sEXPIREDtext: ["لم يكتمل الدفع في الوقت المحدد، فعاد الموعد متاحًا. يمكنك اختيار موعد جديد في أي وقت.", "Die Zahlung wurde nicht rechtzeitig abgeschlossen, die Zeit ist wieder frei. Du kannst jederzeit einen neuen Termin wählen.", "The payment was not completed in time, so the time is free again. You can choose a new time whenever you like."],
  paidRow: ["المبلغ المدفوع", "Bezahlt", "Paid"],
  collectedRow: ["المبلغ المستلم", "Eingegangen", "Received"],
  refundedRow: ["المبلغ المسترد", "Erstattet", "Refunded"],
  keptRow: ["المدفوع بعد الاسترداد", "Bezahlt nach Erstattung", "Paid after refund"],
  openRow: ["المبلغ المتبقي", "Noch offen", "Still open"],
  payRow: ["الدفع", "Zahlung", "Payment"],
  payReceived: ["وصلنا الدفع", "Zahlung eingegangen", "Payment received"],
  depositReceived: ["وصلتنا الدفعة الأولى، والباقي لم يُدفع بعد", "Anzahlung eingegangen, der Rest ist noch offen", "Deposit received, the rest is still open"],
  holdUntil: ["الموعد محجوز لك حتى الساعة {time} يوم {date} بتوقيت برلين. بعد ذلك يعود متاحًا إذا لم يكتمل الدفع.", "Die Zeit ist bis {time} Uhr am {date} (Berliner Zeit) für dich reserviert. Ohne Zahlung wird sie danach wieder frei.", "The time is held for you until {time} on {date} (Berlin time). Without payment it becomes free again after that."],
  paidAsk: ["إذا كنت قد دفعت، راسلنا وسنراجع الأمر معك فورًا.", "Falls du schon bezahlt hast: Schreib uns, wir klären das sofort mit dir.", "If you have already paid, write to us and we will sort it out with you right away."],
  checkLong: ["لم يصلنا تأكيد الدفع بعد. لا تدفع مرة أخرى. إذا لم يصلك بريد التأكيد، راسلنا.", "Die Bestätigung deiner Zahlung ist noch nicht bei uns. Bitte nicht noch einmal zahlen. Kommt keine E-Mail, schreib uns.", "The confirmation of your payment has not reached us yet. Please do not pay again. If no email arrives, write to us."],
  eCalendar: ["تعذّر التحقق من الموعد الآن. حاول مرة أخرى بعد قليل أو راسلنا.", "Wir können den Termin gerade nicht prüfen. Versuch es gleich noch einmal oder schreib uns.", "We cannot check this time right now. Please try again in a moment or write to us."],
  payBind: ["تأكيد الطلب والدفع", "Zahlungspflichtig bestellen", "Order and pay"],
  payTotal: ["الإجمالي المطلوب الآن", "Jetzt zu zahlen", "Due now"],
  payBy: ["للاستفادة من سعر العرض، أتمم الدفع حتى نهاية يوم {date} بتوقيت برلين. نؤكد حجزك تلقائيًا بعد نجاح الدفع.", "Schließe die Zahlung bis zum Ende des {date} (Berliner Zeit) ab, um dir den Angebotspreis zu sichern. Nach erfolgreicher Zahlung bestätigen wir deinen Termin automatisch.", "Complete the payment by the end of {date} (Berlin time) to secure the offer price. We confirm your booking automatically once the payment has succeeded."],
  payAfter: ["نؤكد حجزك تلقائيًا بعد نجاح الدفع.", "Nach erfolgreicher Zahlung bestätigen wir deinen Termin automatisch.", "We confirm your booking automatically once the payment has succeeded."],
  // Orders without an appointment: nothing is held and no date is confirmed.
  payAfterOrder: ["بعد نجاح الدفع تفتح صفحة طلبك، ومنها ترسل لنا ما نحتاجه لنبدأ.", "Nach der Zahlung öffnet sich deine Bestellseite. Dort gibst du uns alles, was wir zum Start brauchen.", "After the payment your order page opens. There you give us everything we need to start."],
  payAfterCall: ["بعد نجاح الدفع تختار مباشرة موعد مكالمتك مع أنس.", "Direkt nach der Zahlung wählst du deinen Termin für das Gespräch mit Anas.", "Right after the payment you pick the time for your call with Anas."],
  holdNote: ["نحجز الموعد لك مؤقتًا أثناء الدفع. إذا لم يكتمل الدفع يعود الموعد متاحًا.", "Wir halten den Termin während der Zahlung für dich frei. Ohne Zahlung wird er wieder frei.", "We hold the time for you while you pay. Without payment it becomes free again."],
  revisionsOne: ["تشمل الباقة جولة تعديلات واحدة لكل فيديو بعد تسليم النسخة الأولى.", "Pro Video ist nach der ersten Lieferung eine Korrekturrunde enthalten.", "One revision round per video is included after the first delivery."],
  revisionsMany: ["تشمل الباقة {n} جولات تعديل لكل فيديو بعد تسليم النسخة الأولى.", "Pro Video sind nach der ersten Lieferung {n} Korrekturrunden enthalten.", "{n} revision rounds per video are included after the first delivery."],
  berlinOnly: ["داخل مدينة برلين فقط", "Nur innerhalb der Stadt Berlin", "Only inside the city of Berlin"],
  berlinHint: ["نتحقق من عنوان التصوير قبل الدفع. لا يشمل العرض براندنبورغ.", "Wir prüfen die Drehadresse vor der Zahlung. Brandenburg ist nicht enthalten.", "We check the shoot address before payment. Brandenburg is not included."],
  street: ["الشارع", "Straße", "Street"],
  houseNo: ["رقم المبنى", "Hausnummer", "House number"],
  zip: ["الرمز البريدي", "PLZ", "Postcode"],
  city: ["المدينة", "Ort", "City"],
  eStreet: ["اكتب اسم الشارع.", "Bitte gib die Straße an.", "Please enter the street."],
  eHouseNo: ["اكتب رقم المبنى.", "Bitte gib die Hausnummer an.", "Please enter the house number."],
  eZip: ["اكتب رمزًا بريديًا من خمسة أرقام.", "Bitte gib eine fünfstellige PLZ an.", "Please enter a five-digit postcode."],
  eCity: ["اكتب اسم المدينة.", "Bitte gib den Ort an.", "Please enter the city."],
  eOutside: ["هذا العنوان خارج مدينة برلين، والعرض متاح داخلها فقط. صحّح العنوان أو اطلب عرضًا خاصًا. لم يُخصم أي مبلغ.", "Diese Adresse liegt außerhalb der Stadt Berlin, das Angebot gilt nur dort. Korrigiere die Adresse oder frage ein individuelles Angebot an. Es wurde nichts abgebucht.", "This address is outside the city of Berlin, where the offer applies. Correct the address or ask for an individual quote. Nothing was charged."],
  eUnverified: ["تعذّر التحقق من هذا العنوان الآن. صحّحه، أو أرسل طلبًا دون دفع وسنراجع العنوان معك. لم يُخصم أي مبلغ.", "Wir konnten diese Adresse gerade nicht prüfen. Korrigiere sie oder sende eine Anfrage ohne Zahlung, wir klären die Adresse mit dir. Es wurde nichts abgebucht.", "We could not verify this address right now. Correct it, or send a request without payment and we will check the address with you. Nothing was charged."],
  sendUnpaid: ["إرسال طلب دون دفع", "Anfrage ohne Zahlung senden", "Send a request without payment"],
  askQuote: ["اطلب عرضًا خاصًا", "Individuelles Angebot anfragen", "Ask for an individual quote"],
  eOfferEnded: ["لم يعد ممكنًا بدء دفعة جديدة بسعر العرض في الوقت المحدد. راجع السعر الحالي واختر موعدك من جديد. لم يُخصم أي مبلغ.", "Zum Angebotspreis lässt sich eine neue Zahlung nicht mehr rechtzeitig starten. Prüfe den aktuellen Preis und wähle deinen Termin neu. Es wurde nichts abgebucht.", "A new payment at the offer price can no longer be started in time. Check the current price and choose your time again. Nothing was charged."],
  ePayStartClosed: ["لم يعد ممكنًا بدء دفعة جديدة بسعر العرض. إذا كانت صفحة الدفع مفتوحة لديك فيمكنك إتمامها. لم يُخصم أي مبلغ. راسلنا لنساعدك.", "Zum Angebotspreis kann keine neue Zahlung mehr gestartet werden. Eine bereits geöffnete Zahlung kannst du noch abschließen. Es wurde nichts abgebucht. Schreib uns, wir helfen dir.", "A new payment at the offer price can no longer be started. A payment page you already have open can still be completed. Nothing was charged. Write to us and we will help."],
  ePayStartClosedUntil: ["لم يعد ممكنًا بدء دفعة جديدة بسعر العرض. الدفعة المفتوحة لديك يمكن إتمامها حتى الساعة {time} يوم {date} بتوقيت برلين. لم يُخصم أي مبلغ.", "Zum Angebotspreis kann keine neue Zahlung mehr gestartet werden. Eine bereits geöffnete Zahlung kannst du noch bis {time} Uhr am {date} (Berliner Zeit) abschließen. Es wurde nichts abgebucht.", "A new payment at the offer price can no longer be started. A payment you already have open can still be completed until {time} on {date} (Berlin time). Nothing was charged."],
  eAddressDown: ["التحقق من العناوين غير متاح حاليًا. حاول مرة أخرى بعد قليل، أو أرسل طلبًا دون دفع. لم يُخصم أي مبلغ.", "Die Adressprüfung ist gerade nicht erreichbar. Versuch es gleich noch einmal oder sende eine Anfrage ohne Zahlung. Es wurde nichts abgebucht.", "We cannot check addresses right now. Please try again in a moment or send a request without payment. Nothing was charged."],
  ePayOpen: ["موعدك محجوز مؤقتًا، لكن صفحة الدفع لم تُفتح. لم يُخصم أي مبلغ. حاول مرة أخرى.", "Dein Termin ist reserviert, aber die Zahlungsseite ließ sich nicht öffnen. Es wurde nichts abgebucht. Versuch es bitte noch einmal.", "Your time is held, but the payment page did not open. Nothing was charged. Please try again."],
  eRequestOnly: ["أرسلت هذا الحجز كطلب دون دفع، لذلك لا يُدفع عبر الإنترنت. سنتواصل معك.", "Diese Buchung hast du als Anfrage ohne Zahlung gesendet, sie wird nicht online bezahlt. Wir melden uns bei dir.", "You sent this booking as a request without payment, so it is not paid online. We will get back to you."],
  toMyBooking: ["فتح صفحة حجزي", "Zu meiner Buchung", "Open my booking"],
  payWindow: ["للاستفادة من سعر العرض: ابدأ الدفع حتى الساعة {startTime} يوم {startDate} وأتمّه حتى الساعة {endTime} يوم {endDate} بتوقيت برلين. نؤكد حجزك تلقائيًا بعد نجاح الدفع.", "Für den Angebotspreis: Starte die Zahlung bis {startTime} Uhr am {startDate} und schließe sie bis {endTime} Uhr am {endDate} ab (Berliner Zeit). Nach erfolgreicher Zahlung bestätigen wir deinen Termin automatisch.", "For the offer price: start the payment by {startTime} on {startDate} and complete it by {endTime} on {endDate} (Berlin time). We confirm your booking automatically once the payment has succeeded."],
  eHold: ["انتهت مدة الحجز المؤقت. اختر الموعد من جديد.", "Die Reservierung ist abgelaufen. Bitte wähle den Termin neu.", "The hold has expired. Please choose the time again."],
  opening: ["نفتح صفحة الدفع الآمنة…", "Sichere Zahlungsseite wird geöffnet …", "Opening the secure payment page…"],
  copyLink: ["نسخ رابط متابعة الحجز", "Link zur Buchung kopieren", "Copy the booking link"],
  copied: ["تم نسخ الرابط", "Link kopiert", "Link copied"],
  moreDetails: ["إضافة تفاصيل", "Weitere Angaben", "Add details"],
  sNEEDS: ["استلمنا دفعتك ونراجع حجزك", "Zahlung erhalten, wir prüfen deine Buchung", "Payment received, we are checking your booking"],
  sNEEDStext: ["وصل الدفع، لكن الموعد يحتاج إلى مراجعة من فريقنا. سنتواصل معك قريبًا. لا تُعد الدفع.", "Deine Zahlung ist da, der Termin muss aber noch von uns geprüft werden. Wir melden uns in Kürze. Bitte nicht noch einmal zahlen.", "Your payment arrived, but the appointment needs a check by our team. We will contact you shortly. Please do not pay again."],
  sPAID: ["تم الدفع وتأكيد حجزك", "Zahlung erhalten, dein Termin ist bestätigt", "Payment received, your booking is confirmed"],
  invoiceSoon: ["نُصدر فاتورتك ونرسلها إلى بريدك الإلكتروني.", "Deine Rechnung wird erstellt und per E-Mail gesendet.", "Your invoice is being issued and will be emailed to you."],
  about2: ["بخصوص", "Zu", "About"],
} as const satisfies Record<string, readonly [string, string, string]>;

export type TextKey = keyof typeof M;
const INDEX = { ar: 0, de: 1, en: 2 } as const;
export type T = (key: TextKey, vars?: Record<string, string | number>) => string;
export const spText = (locale: SpLocale): T => (key, vars) => (vars ? M[key][INDEX[locale]].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? "")) : M[key][INDEX[locale]]);

export const dirOf = (locale: SpLocale) => (locale === "ar" ? "rtl" : "ltr") as "rtl" | "ltr";
const LANG = { ar: "ar-u-nu-latn", de: "de-DE", en: "en-GB" } as const;

/** 399 €, 474,81 €. Arabic and English pages keep the German notation people see on the invoice. */
export function price(amount: string | number, currency = "EUR", locale: SpLocale = "de"): string {
  const n = Number(amount);
  const whole = Math.abs(n - Math.round(n)) < 0.005;
  return new Intl.NumberFormat(locale === "en" ? "en-IE" : "de-DE", { style: "currency", currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(n);
}
export const rate = (value: string) => String(Number(value));

export const BERLIN = "Europe/Berlin";
const fmt = (locale: SpLocale, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LANG[locale], { timeZone: BERLIN, ...o });
export const timeOf = (iso: string, zone = BERLIN) => new Intl.DateTimeFormat("de-DE", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
/** "Istanbul" for "Europe/Istanbul", in the reader's language where the browser knows it. */
export const zoneName = (zone: string) => zone.split("/").pop()!.replace(/_/g, " ");
export const dayLong = (iso: string, locale: SpLocale, zone = BERLIN) => fmt(locale, { timeZone: zone, weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
/** "Fr. 18.12." for places where three dates stand side by side. */
export const dayShort = (iso: string, locale: SpLocale, zone = BERLIN) => `${fmt(locale, { timeZone: zone, weekday: locale === "ar" ? "long" : "short" }).format(new Date(iso))} ${new Intl.DateTimeFormat("de-DE", { timeZone: zone, day: "2-digit", month: "2-digit" }).format(new Date(iso))}`;
export const dateLong = (iso: string, locale: SpLocale) => fmt(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
export const weekday = (iso: string, locale: SpLocale) => fmt(locale, { weekday: locale === "ar" ? "long" : "short" }).format(new Date(iso)).replace(/\.$/, "");
/** Two letters in German and English; Arabic names without the article fit the same column. */
export const weekdayShort = (iso: string, locale: SpLocale) => (locale === "ar" ? fmt(locale, { weekday: "long" }).format(new Date(iso)).replace(/^ال/, "") : fmt(locale, { weekday: "short" }).format(new Date(iso)).replace(/\.$/, "").slice(0, locale === "de" ? 2 : 3));
export const monthName = (iso: string, locale: SpLocale) => fmt(locale, { month: "long", year: "numeric" }).format(new Date(iso));
/** YYYY-MM-DD in Berlin, the key of a day. */
export const dayKey = (iso: string, zone = BERLIN) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

export function duration(minutes: number, locale: SpLocale): string {
  if (minutes < 60) return { ar: `${minutes} دقيقة`, de: `${minutes} Minuten`, en: `${minutes} minutes` }[locale];
  const h = minutes / 60;
  if (locale === "ar") {
    const whole = Math.floor(h);
    const words = whole === 1 ? "ساعة" : whole === 2 ? "ساعتان" : whole <= 10 ? `${whole} ساعات` : `${whole} ساعة`;
    return h === whole ? words : h - whole === 0.5 ? `${words} ونصف` : `${minutes} دقيقة`;
  }
  const n = h.toLocaleString(locale === "de" ? "de-DE" : "en-GB", { maximumFractionDigits: 2 });
  return locale === "de" ? `${n} ${h === 1 ? "Stunde" : "Stunden"}` : `${n} ${h === 1 ? "hour" : "hours"}`;
}

const PLACE = { STUDIO: ["تصوير في الاستوديو ببرلين", "Dreh im Studio in Berlin", "shoot in our Berlin studio"], CUSTOMER_SITE: ["تصوير في موقعك ببرلين", "Dreh bei dir in Berlin", "shoot at your location"], ONLINE: ["عبر الإنترنت أو الهاتف", "online", "online"] } as const;

/** The quiet second line under an offer: time and place for appointments, otherwise the first things that are included. */
export function offerLine(o: Offer, locationType: keyof typeof PLACE | undefined, locale: SpLocale, max = 2): string {
  if ((o.flow === "BOOK_AND_PAY" || o.flow === "FREE_CONSULTATION") && o.durationMinutes && locationType) return locale === "ar" && locationType !== "ONLINE" ? `${duration(o.durationMinutes, locale)} ${PLACE[locationType][0]}` : `${duration(o.durationMinutes, locale)}, ${PLACE[locationType][INDEX[locale]]}`;
  // What the bold line above already says is not repeated, whether in the same words or as the same number.
  const said = (o.summary ?? "").toLowerCase();
  const numbers: string[] = said.match(/\d+/g) ?? [];
  return o.deliverables.filter((d) => !d.toLowerCase().split(/\s+/).every((w) => said.includes(w)) && !numbers.includes(d.match(/\d+/)?.[0] ?? "-")).slice(0, max).join(locale === "ar" ? "، " : ", ");
}
export const isCalendar = (o: Pick<Offer, "flow">) => o.flow === "BOOK_AND_PAY" || o.flow === "FREE_CONSULTATION";
/** Every price stands before VAT. This sentence under it says so, and where VAT and the final price follow. */
export const vatNoteOf = (o: Pick<Offer, "payNow" | "flow" | "priceMode" | "pricing">, locale: SpLocale, later = false): string | null =>
  o.pricing && Number(o.pricing.gross) > 0 ? spText(locale)(later ? "vatNoteLater" : isQuote(o) ? "vatNoteQuote" : o.payNow ? "vatNotePay" : "vatNote", { rate: rate(o.pricing.taxRatePercent) }) : null;
/** The approved sentence about revision rounds, from the offer's own number. */
export const revisionsLine = (o: Pick<Offer, "revisions">, locale: SpLocale): string | null => (o.revisions ? spText(locale)(o.revisions === 1 ? "revisionsOne" : "revisionsMany", { n: o.revisions }) : null);
/** Whether an order of this offer asks the question. */
export const asksScope = (s: Pick<Scope, "groups">, o: Pick<Offer, "group"> | null, quote: boolean) => (s.groups?.length ? Boolean(o?.group && s.groups.includes(o.group)) : quote);
export const isQuote = (o: Pick<Offer, "flow" | "priceMode">) => o.flow === "SCOPE_AND_QUOTE" || o.priceMode !== "FIXED";

const num = (n: number, locale: SpLocale) => n.toLocaleString(locale === "en" ? "en-GB" : "de-DE", { maximumFractionDigits: 1 });
/** What the running offer saves against the regular net price. Counted in cents, never typed. */
export function savingOf(o: Pick<Offer, "pricing" | "sale">): { amount: string; percent: number } | null {
  if (!o.sale || !o.pricing) return null;
  const was = Math.round(Number(o.sale.regular.net) * 100);
  const less = was - Math.round(Number(o.pricing.net) * 100);
  return less > 0 ? { amount: (less / 100).toFixed(2), percent: Math.round((less / was) * 1000) / 10 } : null;
}
export const percent = (n: number, locale: SpLocale) => `−${num(n, locale)}${locale === "de" ? "\u00a0" : ""}%`;

/** "5 Videos": Arabic counts 3 to 10 in the plural, everything above in the singular. */
export const pieces = (n: number, locale: SpLocale) => spText(locale)(locale === "ar" && n >= 3 && n <= 10 ? "videoMany" : "pieces", { n });

/** A counted word in the right form. Arabic has its own forms for one, two, three to ten, and more. */
const counted = (n: number, locale: SpLocale, ar: [string, string, string, string], de: [string, string], en: [string, string]) =>
  locale === "ar" ? (n === 1 ? ar[0] : n === 2 ? ar[1] : `${n} ${n <= 10 ? ar[2] : ar[3]}`) : `${n} ${(locale === "de" ? de : en)[n === 1 ? 0 : 1]}`;
export const months = (n: number, locale: SpLocale) => counted(n, locale, ["شهر واحد", "شهران", "أشهر", "شهرًا"], ["Monat", "Monate"], ["month", "months"]);
export const payments = (n: number, locale: SpLocale) => counted(n, locale, ["دفعة واحدة", "دفعتان", "دفعات", "دفعة"], ["Zahlung", "Zahlungen"], ["payment", "payments"]);
const days = (n: number, locale: SpLocale) => counted(n, locale, ["يوم واحد", "يومين", "أيام", "يومًا"], ["Tag", "Tage"], ["day", "days"]);

type Term = Pick<Offer, "monthly" | "minTermMonths" | "cancelNoticeDays" | "endsAfterTerm">;
/** Said with the amount and the terms, in the price box and right above the paying button: it ends by itself, or it renews until cancelled. */
export function monthlyTerms(o: Term, monthly: string, locale: SpLocale): string {
  const t = spText(locale);
  if (o.endsAfterTerm && o.minTermMonths) return t("fixedTerm", { price: monthly, term: months(o.minTermMonths, locale), payments: payments(o.minTermMonths, locale) });
  return [t("thenMonthly", { price: monthly }), o.minTermMonths ? t("minTerm", { term: months(o.minTermMonths, locale) }) : "", o.cancelNoticeDays ? t("cancelNotice", { days: days(o.cancelNoticeDays, locale) }) : ""].filter(Boolean).join(" ");
}
/** The same in a few words, under the monthly price of a package with a fixed number of payments. */
export const termNote = (o: Term, locale: SpLocale) => (o.monthly && o.endsAfterTerm && o.minTermMonths ? spText(locale)("fixedShort", { term: months(o.minTermMonths, locale) }) : null);

/** The facts of an offer in a fixed order: how much, how long, where. From fields, never from free text. */
export function offerFacts(o: Offer, locale: SpLocale): string[] {
  const t = spText(locale);
  // The service's own word for what comes out (reels, photos, designs) stands in its first matching deliverable.
  const own = o.count ? o.deliverables.find((d) => d.length < 42 && new RegExp(`(^|\\D)${o.count}(\\D|$)`).test(d)) : undefined;
  // Arabic says "two shops" without a number. Only what is about videos may be counted as videos; the rest shows its summary.
  const videos = [o.name, o.summary, ...o.deliverables].some((x) => /فيديو|ريل|فيلم|video|reel|film/i.test(x ?? ""));
  return [own ?? (o.count && videos ? pieces(o.count, locale) : null), isCalendar(o) && o.durationMinutes ? duration(o.durationMinutes, locale) : null, isCalendar(o) && o.location && o.location !== "ONLINE" ? t(`place${o.location}`) : null].filter((x): x is string => Boolean(x));
}
/** 31.12.2026, in Berlin. An end at midnight belongs to the day before it. */
/** 24.12.2026, the same in every language, for a day somebody has to find in a calendar. */
export const dateNumeric = (iso: string, zone = BERLIN) => new Intl.DateTimeFormat("de-DE", { timeZone: zone, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
export const dayNumeric = (iso: string) => new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: BERLIN }).format(new Date(Date.parse(iso) - 1000));
/**
 * The two last moments of an offer price that is paid online, as the Hub sends them on `promotion`
 * (and on a booking's `offer`): `payStartBy`, the last moment a new payment can be started, and `payBy`,
 * the last moment a running payment can be completed. Missing from an older Hub: both null.
 */
export function payWindowOf(source: unknown): { startBy: string | null; completeBy: string | null } {
  const s = (source && typeof source === "object" ? source : {}) as Record<string, unknown>;
  const at = (v: unknown) => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);
  return { startBy: at(s.payStartBy), completeBy: at(s.payBy) };
}
/** A moment as "23:59" and "31.12.2026" in Berlin. One second earlier, so a limit at midnight reads as the day it belongs to. Kept in one piece inside right-to-left text. */
export const momentOf = (iso: string) => {
  const at = new Date(Date.parse(iso) - 1000).toISOString();
  return { time: `\u2066${timeOf(at)}\u2069`, date: `\u2066${dateNumeric(at)}\u2069` };
};
const payMoments = (startBy: string, completeBy: string) => {
  const a = momentOf(startBy), b = momentOf(completeBy);
  return { startTime: a.time, startDate: a.date, endTime: b.time, endDate: b.date };
};
/** The one honest sentence under an offer price. */
export function offerNote(o: Offer, locale: SpLocale): string | null {
  if (!o.sale) return null;
  const t = spText(locale);
  const ends = o.promotion?.endsAt ?? o.sale.endsAt;
  // Paid online: the payment decides. A request: our confirmation decides.
  if (o.payNow) {
    // Two moments when the Hub names them: the last start of a payment and the last completion of a running one.
    const w = payWindowOf(o.promotion);
    return w.startBy && w.completeBy ? t("payWindow", payMoments(w.startBy, w.completeBy)) : t("payBy", { date: dayNumeric(ends) });
  }
  const by = o.promotion?.confirmBy;
  return by ? t("confirmBy", { date: dayNumeric(by) }) : t("saleUntil", { date: dayNumeric(ends) });
}
