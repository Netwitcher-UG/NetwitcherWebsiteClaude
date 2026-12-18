import type { Offer, SpLocale } from "./service-pages";

/** Interface wording of the service pages. Everything about a service itself (texts, prices, terms) comes from the Hub. */
const M = {
  // key: [ar, de, en]
  skip: ["روح للمحتوى", "Zum Inhalt springen", "Skip to content"],
  menu: ["القائمة", "Menü", "Menu"],
  close: ["سكّر", "Schließen", "Close"],
  home: ["الصفحة الرئيسية", "Startseite", "Home"],
  services: ["خدماتنا", "Leistungen", "Services"],
  work: ["أعمالنا", "Arbeiten", "Our work"],
  about: ["مين نحنا", "Über uns", "About us"],
  contact: ["تواصل معنا", "Kontakt", "Contact"],
  imprint: ["بيانات الشركة", "Impressum", "Legal notice (German)"],
  privacy: ["الخصوصية", "Datenschutz", "Privacy (German)"],
  terms: ["الشروط والأحكام", "AGB", "Terms (German)"],
  cookies: ["إعدادات الخصوصية", "Cookie-Einstellungen", "Cookie settings"],
  languages: ["اللغة", "Sprache", "Language"],
  whatsapp: ["اكتبلنا على واتساب", "Per WhatsApp schreiben", "Message us on WhatsApp"],
  from: ["ابتداءً من", "ab", "from"],
  price: ["السعر", "Preis", "Price"],
  perMonth: ["بالشهر", "pro Monat", "per month"],
  once: ["مرة وحدة", "einmalig", "one-off"],
  net: ["قبل الضريبة", "netto", "net"],
  inclVat: ["{gross} مع الضريبة ({rate}%)", "{gross} inkl. {rate} % MwSt.", "{gross} incl. {rate}% VAT"],
  regular: ["السعر العادي", "Regulärer Preis", "Regular price"],
  free: ["مجاناً", "Kostenlos", "Free"],
  onRequest: ["حسب الطلب", "Auf Anfrage", "On request"],
  recommended: ["منقترحها", "Unsere Empfehlung", "Our suggestion"],
  choose: ["اختار هالباقة", "Dieses Paket wählen", "Choose this package"],
  chooseQuote: ["اطلب عرض سعر", "Angebot anfragen", "Ask for a quote"],
  offersTitle: ["الباقات والأسعار", "Pakete und Preise", "Packages and prices"],
  offersQuote: ["الأسعار للبداية. السعر النهائي بيوصلك بعرض مكتوب بعد ما نعرف التفاصيل.", "Startpreise. Den Endpreis bekommen Sie als schriftliches Angebot, sobald wir die Details kennen.", "Starting prices. You get the final price as a written quote once we know the details."],
  inPackage: ["شو بتشمل الباقة؟", "Was ist im Paket enthalten?", "What is in the package?"],
  notIncluded: ["مو مشمول", "Nicht enthalten", "Not included"],
  included: ["شو مشمول", "Das ist enthalten", "What is included"],
  steps: ["كيف بتمشي", "So läuft es ab", "How it works"],
  fit: ["إذا هيك وضعك، بتناسبك", "Passt zu Ihnen, wenn", "A good fit if"],
  faq: ["أسئلة بتنسأل كتير", "Häufige Fragen", "Common questions"],
  reviews: ["شو بيقولوا زباينا", "Das sagen Kunden", "What clients say"],
  extrasRequest: ["إضافات ممكنة حسب الطلب", "Auf Anfrage möglich", "Available on request"],
  play: ["شغّل الفيديو", "Video abspielen", "Play video"],
  pause: ["وقّف الفيديو", "Video anhalten", "Pause video"],
  next: ["التالي", "Weiter", "Next"],
  previous: ["السابق", "Zurück", "Previous"],
  // Flow
  back: ["رجوع", "Zurück", "Back"],
  tabDate: ["الباقة والموعد", "Paket und Termin", "Package and date"],
  tabPackage: ["الباقة", "Paket", "Package"],
  tabScope: ["المواصفات", "Anforderungen", "Requirements"],
  tabTime: ["الموعد", "Termin", "Time"],
  tabPay: ["الدفع", "Zahlung", "Payment"],
  tabDetails: ["بياناتك", "Ihre Daten", "Your details"],
  choosePackage: ["اختار باقتك", "Paket wählen", "Choose your package"],
  chooseProject: ["شو أقرب شي لمشروعك؟", "Was kommt Ihrem Projekt am nächsten?", "Which comes closest to your project?"],
  chooseShoot: ["اختار موعد التصوير", "Drehtermin wählen", "Choose your shoot date"],
  chooseStudio: ["اختار وقت الاستوديو", "Studiozeit wählen", "Choose your studio time"],
  chooseCall: ["اختار موعد المكالمة", "Termin für das Gespräch", "Choose a time for the call"],
  morning: ["قبل الضهر", "Vormittag", "Morning"],
  afternoon: ["بعد الضهر", "Nachmittag", "Afternoon"],
  evening: ["المسا", "Abend", "Evening"],
  freeTimes: ["{n} أوقات فاضية", "{n} freie Zeiten", "{n} free times"],
  berlinTime: ["بتوقيت برلين", "Berliner Zeit", "Berlin time"],
  extras: ["بدك تزيد شي؟", "Möchten Sie etwas ergänzen?", "Anything to add?"],
  today: ["المطلوب اليوم", "Heute zu zahlen", "Due today"],
  total: ["المجموع", "Gesamt", "Total"],
  netLine: ["السعر قبل الضريبة", "Nettopreis", "Net price"],
  vatLine: ["ضريبة {rate}%", "MwSt. {rate} %", "VAT {rate}%"],
  rest: ["الباقي بعد التنفيذ", "Rest nach der Leistung", "Remaining, after delivery"],
  thenMonthly: ["وبعدها {price} كل شهر، لحد ما تلغي.", "Danach {price} jeden Monat, bis Sie kündigen.", "Then {price} every month until you cancel."],
  minTerm: ["أقل مدة: {n} شهر.", "Mindestlaufzeit: {n} Monate.", "Minimum term: {n} months."],
  cancelNotice: ["الإلغاء قبل {n} يوم من نهاية الشهر.", "Kündigung bis {n} Tage vor Monatsende.", "Cancel up to {n} days before the month ends."],
  unsure: ["محتار شو بيناسبك؟", "Unsicher, was zu Ihnen passt?", "Not sure what fits?"],
  talkFree: ["احجز استشارة مجانية", "Kostenlos beraten lassen", "Book a free call"],
  yourTime: ["موعدك", "Ihr Termin", "Your time"],
  toPay: ["متابعة للدفع", "Weiter zur Zahlung", "Continue to payment"],
  toDetails: ["متابعة وإدخال البيانات", "Weiter zu Ihren Daten", "Continue to your details"],
  payNow: ["ادفع {price}", "{price} bezahlen", "Pay {price}"],
  bookFree: ["ثبّت الموعد", "Termin bestätigen", "Confirm the appointment"],
  sendRequest: ["ابعت طلب الموعد", "Termin anfragen", "Request this date"],
  sendQuote: ["اطلب عرض السعر", "Angebot anfragen", "Request the quote"],
  stripe: ["دفع آمن عبر Stripe", "Sichere Zahlung über Stripe", "Secure payment with Stripe"],
  requestHint: ["منأكدلك الموعد والسعر، وبعدها بتدفع. هلق ما في دفع.", "Wir bestätigen Termin und Preis, erst danach zahlen Sie. Jetzt wird nichts abgebucht.", "We confirm the date and price first, then you pay. Nothing is charged now."],
  orderHint: ["منأكدلك الطلب والسعر، وبعدها بتدفع. هلق ما في دفع.", "Wir bestätigen Auftrag und Preis, erst danach zahlen Sie. Jetzt wird nichts abgebucht.", "We confirm the order and price first, then you pay. Nothing is charged now."],
  quoteHint: ["هاد سعر تقديري. منبعتلك عرض مكتوب، وما بتدفع شي قبل ما توافق.", "Das ist eine Schätzung. Sie bekommen ein schriftliches Angebot und zahlen erst nach Ihrer Zusage.", "This is an estimate. You get a written quote and pay nothing until you accept it."],
  freeHint: ["مجاناً وبدون التزام.", "Kostenlos und unverbindlich.", "Free, with no obligation."],
  loadingTimes: ["عم نجيب المواعيد الفاضية", "Freie Zeiten werden geladen", "Loading available times"],
  noTimes: ["ما في مواعيد فاضية بهالشهر.", "In diesem Monat ist nichts mehr frei.", "Nothing is free this month."],
  nearest: ["أقرب مواعيد فاضية", "Nächste freie Termine", "Next available times"],
  jumped: ["هالشهر مليان. هي أقرب مواعيد.", "Dieser Monat ist ausgebucht. Das sind die nächsten Termine.", "This month is full. These are the next dates."],
  timesFailed: ["ما قدرنا نجيب المواعيد.", "Die Zeiten konnten nicht geladen werden.", "We could not load the times."],
  retry: ["جرّب كمان مرة", "Erneut versuchen", "Try again"],
  noFit: ["ما في موعد بيناسبك؟", "Kein Termin passt?", "No time suits you?"],
  callback: ["خلينا نتصل فيك", "Rückruf anfragen", "Ask for a call back"],
  callbackTitle: ["منتصل فيك ومنلاقي موعد", "Wir rufen an und finden einen Termin", "We call you and find a date"],
  callbackSend: ["ابعت الطلب", "Anfrage senden", "Send request"],
  callbackDone: ["وصلنا طلبك. منتواصل معك لنلاقي موعد.", "Ihre Anfrage ist da. Wir melden uns, um einen Termin zu finden.", "We have your request and will get in touch to find a date."],
  prevMonth: ["الشهر السابق", "Voriger Monat", "Previous month"],
  nextMonth: ["الشهر الجاي", "Nächster Monat", "Next month"],
  timeGone: ["هالموعد ما عاد فاضي. اختار وقت تاني.", "Diese Zeit ist nicht mehr frei. Bitte wählen Sie eine andere.", "That time is no longer free. Please choose another."],
  timeDropped: ["الوقت يلي اخترته ما بيكفي لهالاختيار. اختار وقت تاني.", "Ihre Zeit reicht für diese Auswahl nicht. Bitte wählen Sie eine andere.", "The time you picked is too short for this choice. Please choose another."],
  pickPackage: ["اختار باقة لنكمل.", "Bitte wählen Sie ein Paket.", "Please choose a package."],
  pickTime: ["اختار يوم ووقت لنكمل.", "Bitte wählen Sie Tag und Uhrzeit.", "Please choose a day and time."],
  pickScope: ["جاوب على هالسؤال لنكمل.", "Bitte beantworten Sie diese Frage.", "Please answer this question."],
  multiple: ["فيك تختار أكتر من جواب", "Mehrere Antworten möglich", "Choose as many as apply"],
  linkGone: ["الباقة يلي بالرابط ما عادت متوفرة. هي الباقات المتاحة هلق.", "Das Paket aus dem Link gibt es nicht mehr. Das sind die aktuellen Pakete.", "The package in your link is no longer available. These are the current ones."],
  noMonthly: ["ما في اشتراك شهري لهالخدمة هلق. الأسعار لمرة وحدة.", "Für diese Leistung gibt es derzeit kein Monatspaket. Die Preise gelten einmalig.", "There is no monthly plan for this service right now. Prices are one-off."],
  // Booking in four steps
  stepPackage: ["الباقة", "Paket", "Package"],
  stepTime: ["الموعد", "Termin", "Date"],
  stepDetails: ["بياناتك", "Ihre Daten", "Your details"],
  stepReview: ["المراجعة", "Prüfen", "Review"],
  stepOf: ["الخطوة {n} من {m}", "Schritt {n} von {m}", "Step {n} of {m}"],
  bookingSteps: ["خطوات الحجز", "Schritte der Buchung", "Booking steps"],
  toTime: ["اختار الموعد", "Termin wählen", "Choose a date"],
  toReview: ["راجع طلبك", "Angaben prüfen", "Review your request"],
  reviewTitle: ["نظرة أخيرة قبل ما تبعت طلبك", "Ein letzter Blick, bevor Sie anfragen", "One last look before you send it"],
  notHeld: ["الموعد ما بينحجز إلا بعد ما نأكدلك ياه.", "Der Termin ist erst reserviert, wenn wir ihn bestätigt haben.", "The time is only reserved once we have confirmed it."],
  compare: ["الباقات بنظرة وحدة", "Die Pakete im Überblick", "The packages at a glance"],
  yourPrice: ["السعر", "Preis", "Price"],
  reviewTitlePay: ["راجع طلبك قبل الدفع", "Bitte prüfen Sie Ihre Buchung", "Check your booking before you pay"],
  contactData: ["بيانات التواصل", "Kontaktdaten", "Contact details"],
  after: ["شو بصير بعد ما تبعت الطلب؟", "Wie geht es nach der Anfrage weiter?", "What happens after you send it?"],
  after1: ["منراجع الموعد ومنأكدلك ياه عالإيميل. لحد وقتها هو طلب، مو حجز مثبّت.", "Wir prüfen den Termin und bestätigen ihn per E-Mail. Bis dahin ist es eine Anfrage, keine feste Buchung.", "We check the date and confirm it by email. Until then it is a request, not a fixed booking."],
  after2: ["الدفع بعد التأكيد. هلق ما بينسحب شي.", "Bezahlt wird erst nach der Bestätigung. Jetzt wird nichts abgebucht.", "You pay after the confirmation. Nothing is charged now."],
  after4: ["هي الصفحة بتورجيك دايماً وين صار طلبك. احفظ الرابط.", "Diese Seite zeigt immer den aktuellen Stand. Speichern Sie den Link.", "This page always shows the current status. Save the link."],
  offerLate: ["مدة العرض خلصت قبل ما يتأكّد الموعد. منحكي معك بالسعر قبل ما نثبّت شي.", "Die Angebotsfrist ist vorbei, bevor der Termin bestätigt wurde. Wir klären den Preis mit Ihnen, bevor etwas fest ist.", "The offer ended before the date was confirmed. We will agree the price with you before anything is fixed."],
  promoBy: ["أكّد موعدك لغاية {date}", "Termin bis {date} bestätigen lassen", "Get your date confirmed by {date}"],
  privacyDoc: ["سياسة الخصوصية", "Datenschutzerklärung", "privacy policy (German)"],
  after3: ["بيوصلك رابط خاص لموعدك، وفيه بتشوف حالة الطلب.", "Sie bekommen einen persönlichen Link, auf dem Sie den Stand der Anfrage sehen.", "You get a personal link that shows the status of your request."],
  summary: ["طلبك", "Ihre Auswahl", "Your choice"],
  showSummary: ["تفاصيل السعر", "Preis und Details", "Price and details"],
  packageHas: ["شو بتشمل الباقة؟", "Was ist im Paket enthalten?", "What is in the package?"],
  save: ["وفّر {amount}", "Sie sparen {amount}", "Save {amount}"],
  offerPrice: ["سعر العرض", "Aktionspreis", "Offer price"],
  offerBadge: ["عرض", "Aktion", "Offer"],
  confirmBy: ["السعر بيثبت إذا تأكّد الموعد لغاية {date}. الطلب لحاله ما بيثبّت السعر.", "Der Preis gilt, wenn der Termin bis {date} bestätigt ist. Die Anfrage allein sichert ihn nicht.", "The price applies if the date is confirmed by {date}. A request alone does not secure it."],
  saleUntil: ["سعر العرض لغاية {date}.", "Aktionspreis bis {date}.", "Offer price until {date}."],
  offerOver: ["خلص العرض هلق. هاد السعر الحالي.", "Die Aktion ist gerade zu Ende gegangen. Das ist der aktuelle Preis.", "The offer has just ended. This is the current price."],
  noTimePicked: ["لسا ما اخترت موعد", "Noch kein Termin gewählt", "No date chosen yet"],
  moreTimes: ["كل المواعيد", "Alle Termine", "All dates"],
  videoMany: ["{n} فيديوهات", "{n} Videos", "{n} videos"],
  details: ["التفاصيل", "Details", "Details"],
  compareAll: ["كل الباقات", "Alle Pakete", "All packages"],
  restored: ["كمّلنا من محل ما وقفت.", "Wir machen dort weiter, wo Sie waren.", "We continue where you left off."],
  // Form
  name: ["الاسم الكامل", "Vor- und Nachname", "Full name"],
  email: ["الإيميل", "E-Mail", "Email"],
  emailHint: ["منبعتلك التأكيد لهون.", "Hierhin schicken wir die Bestätigung.", "We send the confirmation here."],
  phone: ["رقم الموبايل", "Telefon", "Phone"],
  optional: ["اختياري", "optional", "optional"],
  company: ["اسم الشركة", "Firma", "Company"],
  address: ["عنوان التصوير", "Adresse des Drehorts", "Address of the shoot"],
  note: ["شو لازم نعرف؟", "Was sollten wir wissen?", "Anything we should know?"],
  topic: ["عن شو بدك نحكي؟", "Worum geht es?", "What is it about?"],
  business: ["شركة", "Firma", "Business"],
  consumer: ["شخص", "Privat", "Private"],
  buyer: ["عم تحجز كـ", "Sie buchen als", "You are booking as"],
  meetingHow: ["كيف منحكي؟", "Wie möchten Sie sprechen?", "How shall we talk?"],
  meet: ["Google Meet", "Google Meet", "Google Meet"],
  byPhone: ["تلفون", "Telefon", "Phone call"],
  legal: ["بموافق على", "Ich akzeptiere die", "I accept the"],
  legalAnd: ["وقريت", "und habe die", "and have read the"],
  legalEnd: ["", "gelesen", ""],
  yourOrder: ["طلبك", "Ihre Auswahl", "Your choice"],
  change: ["تعديل", "Ändern", "Change"],
  eName: ["اكتب اسمك.", "Bitte geben Sie Ihren Namen ein.", "Please enter your name."],
  eEmail: ["اكتب إيميل صحيح، مثلاً name@firma.de.", "Bitte geben Sie eine gültige E-Mail ein, z. B. name@firma.de.", "Please enter a valid email, e.g. name@company.com."],
  ePhone: ["اكتب رقم منقدر نتصل عليه.", "Bitte geben Sie eine Telefonnummer ein.", "Please enter a phone number."],
  eAddress: ["اكتب وين رح نصوّر.", "Bitte geben Sie den Drehort an.", "Please enter where we shoot."],
  eLegal: ["لازم توافق على الشروط لنكمل.", "Bitte akzeptieren Sie die AGB.", "Please accept the terms."],
  eFailed: ["ما مشي الحال. بياناتك لسا هون، جرّب كمان مرة.", "Das hat nicht geklappt. Ihre Angaben sind noch da, bitte versuchen Sie es erneut.", "That did not work. Your details are still here, please try again."],
  ePrice: ["السعر تغيّر هلق. شوف السعر الجديد وكمّل إذا بيناسبك.", "Der Preis hat sich gerade geändert. Bitte prüfen Sie ihn noch einmal.", "The price has just changed. Please check it again."],
  ePayments: ["الدفع أونلاين مو شغّال هلق. طلبك محفوظ، ومنتواصل معك.", "Online-Zahlung ist gerade nicht möglich. Ihre Auswahl ist gespeichert, wir melden uns.", "Online payment is not available right now. Your choice is saved and we will contact you."],
  eLimit: ["محاولات كتيرة ورا بعض. استنى كم دقيقة وجرّب.", "Zu viele Versuche. Bitte warten Sie ein paar Minuten.", "Too many attempts. Please wait a few minutes."],
  sending: ["لحظة", "Einen Moment", "One moment"],
  previewNote: ["معاينة: هالصفحة مو منشورة، وأي حجز هون تجريبي.", "Vorschau: nicht veröffentlicht, Buchungen hier sind Tests.", "Preview: not published, bookings here are tests."],
  testDone: ["الحجز التجريبي مشي. ما انبعت شي وما في دفع.", "Testbuchung hat funktioniert. Es wurde nichts verschickt oder bezahlt.", "The test booking worked. Nothing was sent or charged."],
  // Personal pages
  yourBooking: ["موعدك", "Ihr Termin", "Your appointment"],
  yourOrderPage: ["طلبك", "Ihre Bestellung", "Your order"],
  reference: ["الرقم", "Nummer", "Reference"],
  when: ["إيمتى", "Wann", "When"],
  where: ["وين", "Wo", "Where"],
  atStudio: ["استوديو نتويتشر، {address}", "Netwitcher Studio, {address}", "Netwitcher studio, {address}"],
  atCustomer: ["عندك", "Bei Ihnen vor Ort", "At your location"],
  online: ["أونلاين على Google Meet", "Online mit Google Meet", "Online with Google Meet"],
  phoneCall: ["منتصل فيك على رقمك", "Wir rufen Sie an", "We call you"],
  joinMeet: ["افتح Google Meet", "Google Meet öffnen", "Open Google Meet"],
  linkGoneTitle: ["هالرابط ما عاد شغّال", "Dieser Link ist nicht mehr gültig", "This link no longer works"],
  linkGoneText: ["يمكن خلصت مدته. اكتبلنا ومنساعدك.", "Er ist vielleicht abgelaufen. Schreiben Sie uns, wir helfen gern.", "It may have expired. Write to us and we will help."],
  sCONFIRMED: ["موعدك مثبّت", "Ihr Termin steht", "Your appointment is confirmed"],
  sCONFIRMEDtext: ["احفظ هالصفحة، فيها كل تفاصيل موعدك. وبتوصلك كمان عالإيميل.", "Speichern Sie diese Seite: Hier stehen alle Details zu Ihrem Termin. Sie kommen auch per E-Mail.", "Save this page: it has all the details of your appointment. They also arrive by email."],
  sHELD: ["موعدك محجوز مؤقتاً", "Ihre Zeit ist kurz reserviert", "Your time is held for a moment"],
  sHELDtext: ["كمّل الدفع لنثبّته. الحجز بينلغى لحاله إذا ما اندفع.", "Bitte zahlen Sie, damit der Termin fest ist. Ohne Zahlung wird die Zeit wieder frei.", "Complete the payment to confirm it. Without payment the time is released."],
  sCHECK: ["عم نتأكد من الدفع", "Wir prüfen die Zahlung", "Checking your payment"],
  sCHECKtext: ["بياخد عادةً ثواني. فيك تترك الصفحة، التأكيد بيوصلك عالإيميل.", "Das dauert meist nur Sekunden. Sie können die Seite schließen, die Bestätigung kommt per E-Mail.", "This usually takes seconds. You can leave this page, the confirmation comes by email."],
  sREQUEST: ["شكرًا، وصلنا طلبك", "Danke, Ihre Anfrage ist bei uns", "Thank you, we have your request"],
  sREQUESTtext: ["منراجع الموعد ومنرد عليك عالإيميل. الموعد لسا مو مثبّت.", "Wir prüfen den Termin und melden uns per E-Mail. Er ist noch nicht bestätigt.", "We will check the date and get back to you by email. It is not confirmed yet."],
  sCANCELLED: ["الموعد ملغى", "Der Termin ist storniert", "The appointment is cancelled"],
  sCANCELLEDtext: ["إذا بدك موعد تاني، فيك تحجز من جديد.", "Sie können jederzeit einen neuen Termin buchen.", "You can book a new time whenever you like."],
  sCOMPLETED: ["الموعد خلص", "Der Termin ist vorbei", "The appointment is over"],
  sCOMPLETEDtext: ["شكراً لوقتك.", "Danke für Ihre Zeit.", "Thank you for your time."],
  move: ["غيّر الموعد", "Termin verschieben", "Change the time"],
  moveTo: ["ثبّت الموعد الجديد", "Neuen Termin bestätigen", "Confirm the new time"],
  moved: ["تغيّر الموعد.", "Der Termin ist verschoben.", "The appointment has been moved."],
  cancel: ["ألغي الموعد", "Termin absagen", "Cancel the appointment"],
  cancelSure: ["أكيد بدك تلغي الموعد؟", "Möchten Sie den Termin wirklich absagen?", "Do you really want to cancel?"],
  cancelYes: ["إي، ألغيه", "Ja, absagen", "Yes, cancel it"],
  keep: ["لا، خليه", "Nein, behalten", "No, keep it"],
  changeUntil: ["فيك تغيّر أو تلغي لحد {n} ساعة قبل الموعد.", "Ändern oder absagen können Sie bis {n} Stunden vorher.", "You can change or cancel up to {n} hours before."],
  changeAsk: ["بدك تغيّر أو تلغي الموعد؟ احكي معنا.", "Sie möchten verschieben oder absagen? Melden Sie sich bei uns.", "Need to move or cancel? Please contact us."],
  tooLate: ["الموعد قريب كتير للتغيير من هون. احكي معنا.", "Für eine Änderung ist es hier zu spät. Bitte melden Sie sich direkt.", "It is too late to change this here. Please contact us."],
  oPENDING: ["باقي الدفع", "Zahlung noch offen", "Payment is still open"],
  oPENDINGtext: ["طلبك محفوظ. منبلّش بعد الدفع.", "Ihre Bestellung ist gespeichert. Nach der Zahlung fangen wir an.", "Your order is saved. We start after payment."],
  oPAID: ["وصل الدفع، شكراً", "Zahlung erhalten, vielen Dank", "Payment received, thank you"],
  oPAIDtext: ["باقي خطوة: عبّيلنا المعلومات لنبلّش.", "Noch ein Schritt: Geben Sie uns die Angaben, damit wir starten können.", "One step left: give us the details so we can start."],
  oREADYtext: ["عنا كل شي منحتاجه. منتواصل معك بالخطوة الجاية.", "Wir haben alles, was wir brauchen, und melden uns mit dem nächsten Schritt.", "We have everything we need and will contact you with the next step."],
  oQUOTE: ["وصلنا طلبك", "Ihre Anfrage ist da", "We have your request"],
  oQUOTEtext: ["منراجع المواصفات ومنبعتلك عرض مكتوب عالإيميل. إذا بتحب، منحكي قبل بمكالمة مجانية.", "Wir prüfen die Angaben und schicken Ihnen ein schriftliches Angebot. Gern sprechen wir vorher kurz.", "We check the details and email you a written quote. If you like, we can talk first."],
  oOFFER: ["عرض السعر جاهز", "Ihr Angebot ist da", "Your quote is ready"],
  oOFFERtext: ["شوفه، وإذا بيناسبك وافق عليه من هون.", "Sehen Sie es sich an und nehmen Sie es hier an, wenn es passt.", "Take a look and accept it here if it suits you."],
  oACCEPTED: ["وافقت على العرض", "Sie haben das Angebot angenommen", "You accepted the quote"],
  oDECLINED: ["رفضت العرض", "Sie haben das Angebot abgelehnt", "You declined the quote"],
  oDECLINEDtext: ["إذا بدك نعدّله، اكتبلنا.", "Wenn wir es anpassen sollen, schreiben Sie uns.", "If you would like us to adjust it, write to us."],
  oCLOSED: ["الطلب مسكّر", "Die Bestellung ist geschlossen", "This order is closed"],
  accept: ["موافق على العرض", "Angebot annehmen", "Accept the quote"],
  decline: ["ما بيناسبني", "Ablehnen", "Decline"],
  validUntil: ["صالح لـ {date}", "Gültig bis {date}", "Valid until {date}"],
  bookCall: ["احجز مكالمة مجانية", "Kostenloses Gespräch buchen", "Book a free call"],
  intakeTitle: ["المعلومات لنبلّش", "Angaben zum Start", "Details to get started"],
  intakeSave: ["احفظ وكمّل بعدين", "Speichern und später weitermachen", "Save and continue later"],
  intakeDone: ["ابعتهم", "Absenden", "Send"],
  intakeSaved: ["انحفظت.", "Gespeichert.", "Saved."],
  intakeMissing: ["في حقول مطلوبة ناقصة.", "Es fehlen noch Pflichtangaben.", "Some required details are missing."],
  files: ["الملفات", "Dateien", "Files"],
  filesHint: ["صور، فيديو، PDF أو ZIP، لحد 20 ميغا للملف. للأكبر، حط رابط Drive خاص فوق.", "Bilder, Videos, PDF oder ZIP bis 20 MB pro Datei. Für Größeres geben Sie oben einen privaten Drive-Link an.", "Images, video, PDF or ZIP up to 20 MB each. For larger files, add a private Drive link above."],
  addFile: ["زيد ملف", "Datei hinzufügen", "Add a file"],
  uploading: ["عم يتحمّل", "Wird hochgeladen", "Uploading"],
  fileBad: ["هالملف ما مشي. شوف النوع والحجم.", "Diese Datei geht nicht. Bitte prüfen Sie Typ und Größe.", "That file was not accepted. Please check its type and size."],
  credits: ["رصيدك لهالشهر", "Ihr Guthaben in diesem Monat", "Your balance this month"],
  creditLine: ["باقي {left} من {total}", "{left} von {total} übrig", "{left} of {total} left"],
  renews: ["بيتجدد بـ {date}", "Verlängert sich am {date}", "Renews on {date}"],
  ends: ["بينتهي بـ {date}", "Endet am {date}", "Ends on {date}"],
  subCancel: ["للإلغاء أو التوقيف المؤقت، اكتبلنا.", "Zum Kündigen oder Pausieren schreiben Sie uns.", "To cancel or pause, write to us."],
  shootTitle: ["احجز موعد التصوير المشمول", "Enthaltenen Dreh buchen", "Book your included shoot"],
  shootBook: ["ثبّت موعد التصوير", "Drehtermin bestätigen", "Confirm the shoot"],
  shootDone: ["موعد التصوير مثبّت:", "Ihr Drehtermin steht:", "Your shoot is booked:"],
  videos: ["فيديوهات", "Videos", "videos"], shoots: ["جلسات تصوير", "Drehs", "shoots"], designs: ["تصاميم", "Designs", "designs"], posts: ["منشورات", "Beiträge", "posts"], products: ["منتجات", "Produkte", "products"],
  // Consent
  place: ["وين بدك التصوير؟", "Wo soll gedreht werden?", "Where should we shoot?"],
  placeSTUDIO: ["بالاستوديو", "Im Studio", "In studio"],
  placeCUSTOMER_SITE: ["عندك", "Bei Ihnen vor Ort", "At your location"],
  placeONLINE: ["أونلاين", "Online", "Online"],
  placeChanged: ["غيّرت المكان، فتغيّر السعر والمواعيد. اختار موعد جديد.", "Der Ort ist neu, damit auch Preis und Termine. Bitte wählen Sie eine neue Zeit.", "The place changed, and so did price and times. Please choose a new time."],
  placeMoved: ["تغيّر مكان هالعرض. شوف السعر والموعد من جديد.", "Der Ort dieses Angebots hat sich geändert. Bitte prüfen Sie Preis und Termin.", "The place of this offer has changed. Please check price and time again."],
  budgetTitle: ["بنفس الميزانية", "Gleiches Budget", "Same budget"],
  budgetText: ["نفس السعر، بس الكمية بتختلف حسب المكان.", "Gleicher Preis, der Umfang hängt vom Ort ab.", "Same price, the scope depends on the place."],
  pieces: ["{n} فيديو", "{n} Videos", "{n} videos"],
  campaignEnded: ["خلص عرض «{label}». هي الأسعار الحالية.", "Das Angebot „{label}“ ist beendet. Das sind die aktuellen Preise.", "The offer “{label}” has ended. These are the current prices."],
  campaignUntil: ["العرض لغاية {date}", "Angebot bis {date}", "Offer until {date}"],
  campRequest: ["اطلب موعد تصوير", "Drehtermin anfragen", "Request a shoot"],
  campPay: ["احجز وادفع", "Buchen und bezahlen", "Book and pay"],
  campFree: ["احجز استشارة مجانية", "Kostenlose Beratung buchen", "Book a free call"],
  campAsk: ["اطلب عرض سعر", "Angebot anfragen", "Request a quote"],
  campBuy: ["اطلب وادفع", "Bestellen und bezahlen", "Order and pay"],
  campNext: ["الخطوة الجاية:", "Nächster Schritt:", "Next step:"],
  campRequestNext: ["اختار اليوم والساعة وابعت طلبك. منأكدلك الموعد، وهلق ما في دفع.", "Tag und Uhrzeit wählen und Anfrage senden. Wir bestätigen den Termin, jetzt wird nichts bezahlt.", "Choose a day and time and send your request. We confirm the shoot, nothing is paid now."],
  campPayNext: ["اختار اليوم والساعة وادفع أونلاين.", "Tag und Uhrzeit wählen und online bezahlen.", "Choose a day and time and pay online."],
  campFreeNext: ["اختار اليوم والساعة. المكالمة ما بتكلفك شي.", "Tag und Uhrzeit wählen. Das Gespräch kostet nichts.", "Choose a day and time. The call costs nothing."],
  campAskNext: ["احكيلنا شو بدك، ومنبعتلك عرض سعر.", "Sagen Sie uns, was Sie brauchen. Sie bekommen ein Angebot.", "Tell us what you need and we send you a quote."],
  campBuyNext: ["اختار الباقة وادفع أونلاين، وبعدها منطلب منك التفاصيل.", "Paket wählen und online bezahlen, danach fragen wir die Details ab.", "Choose a package and pay online, then we ask for the details."],
  campOver: ["خلص عرض «{label}». اكتبلنا ومنخبرك شو المتاح هلق.", "Das Angebot „{label}“ ist beendet. Schreiben Sie uns, was gerade möglich ist.", "The offer “{label}” has ended. Message us to see what is available now."],
  campNone: ["هالعرض مو متاح هلق. اكتبلنا ومنساعدك.", "Dieses Angebot ist gerade nicht verfügbar. Schreiben Sie uns.", "This offer is not available right now. Message us."],
  campOften: ["كل قديش؟", "Wie oft?", "How often?"],
  nextFree: ["أقرب مواعيد فاضية", "Nächste freie Termine", "Next free times"],
  shootLength: ["المدة: {d}", "Dauer: {d}", "Length: {d}"],
  zone: ["التوقيت", "Zeitzone", "Time zone"],
  zoneMine: ["توقيتي: {z}", "Meine Zeit: {z}", "My time: {z}"],
  zoneIn: ["بتوقيت {z}", "Zeit in {z}", "{z} time"],
  zoneBerlin: ["ببرلين: {t}", "In Berlin: {t}", "In Berlin: {t}"],
  consentTitle: ["بتسمحلنا نقيس الإعلانات؟", "Dürfen wir Werbung messen?", "May we measure our ads?"],
  consentText: ["بموافقتك منستخدم {tools} لنعرف أي إعلان جابك. بدونها الموقع بيمشي عادي.", "Mit Ihrem Ja nutzen wir {tools}, um zu sehen, welche Anzeige wirkt. Ohne Ja funktioniert alles genauso.", "With your OK we use {tools} to see which ad brought you here. Without it everything works the same."],
  consentYes: ["موافق", "Zustimmen", "Agree"],
  consentNo: ["لا، شكراً", "Ablehnen", "Decline"],
  consentNow: ["اختيارك هلق: {state}", "Ihre Wahl: {state}", "Your choice: {state}"],
  consentOn: ["مسموح", "erlaubt", "allowed"],
  consentOff: ["غير مسموح", "nicht erlaubt", "not allowed"],
  unavailable: ["الصفحة مو جاهزة هلق", "Diese Seite ist gerade nicht erreichbar", "This page is not available right now"],
  unavailableText: ["جرّب بعد شوي، أو اكتبلنا على واتساب ومنساعدك فوراً.", "Bitte versuchen Sie es gleich noch einmal oder schreiben Sie uns per WhatsApp.", "Please try again shortly, or message us on WhatsApp."],
  notFound: ["ما لقينا هالصفحة", "Diese Seite gibt es nicht", "We could not find that page"],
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
    const words = whole === 1 ? "ساعة" : whole === 2 ? "ساعتين" : whole <= 10 ? `${whole} ساعات` : `${whole} ساعة`;
    return h === whole ? words : h - whole === 0.5 ? `${words} ونص` : `${minutes} دقيقة`;
  }
  const n = h.toLocaleString(locale === "de" ? "de-DE" : "en-GB", { maximumFractionDigits: 2 });
  return locale === "de" ? `${n} ${h === 1 ? "Stunde" : "Stunden"}` : `${n} ${h === 1 ? "hour" : "hours"}`;
}

const PLACE = { STUDIO: ["تصوير بالاستوديو ببرلين", "Dreh im Studio in Berlin", "shoot in our Berlin studio"], CUSTOMER_SITE: ["تصوير عندك", "Dreh bei Ihnen vor Ort", "shoot at your location"], ONLINE: ["أونلاين أو تلفون", "online", "online"] } as const;

/** The quiet second line under an offer: time and place for appointments, otherwise the first things that are included. */
export function offerLine(o: Offer, locationType: keyof typeof PLACE | undefined, locale: SpLocale, max = 2): string {
  if ((o.flow === "BOOK_AND_PAY" || o.flow === "FREE_CONSULTATION") && o.durationMinutes && locationType) return locale === "ar" && locationType !== "ONLINE" ? `${duration(o.durationMinutes, locale)} ${PLACE[locationType][0]}` : `${duration(o.durationMinutes, locale)}, ${PLACE[locationType][INDEX[locale]]}`;
  // What the bold line above already says is not repeated, whether in the same words or as the same number.
  const said = (o.summary ?? "").toLowerCase();
  const numbers: string[] = said.match(/\d+/g) ?? [];
  return o.deliverables.filter((d) => !d.toLowerCase().split(/\s+/).every((w) => said.includes(w)) && !numbers.includes(d.match(/\d+/)?.[0] ?? "-")).slice(0, max).join(locale === "ar" ? "، " : ", ");
}
export const isCalendar = (o: Pick<Offer, "flow">) => o.flow === "BOOK_AND_PAY" || o.flow === "FREE_CONSULTATION";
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

/** The facts of an offer in a fixed order: how much, how long, where. From fields, never from free text. */
export function offerFacts(o: Offer, locale: SpLocale): string[] {
  const t = spText(locale);
  // The service's own word for what comes out (reels, photos, designs) stands in its first matching deliverable.
  const own = o.count ? o.deliverables.find((d) => d.length < 42 && new RegExp(`(^|\\D)${o.count}(\\D|$)`).test(d)) : undefined;
  return [own ?? (o.count ? pieces(o.count, locale) : null), isCalendar(o) && o.durationMinutes ? duration(o.durationMinutes, locale) : null, isCalendar(o) && o.location && o.location !== "ONLINE" ? t(`place${o.location}`) : null].filter((x): x is string => Boolean(x));
}
/** 31.12.2026, in Berlin. An end at midnight belongs to the day before it. */
export const dayNumeric = (iso: string) => new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: BERLIN }).format(new Date(Date.parse(iso) - 1000));
/** The one honest sentence under an offer price. */
export function offerNote(o: Offer, locale: SpLocale): string | null {
  if (!o.sale) return null;
  const t = spText(locale);
  const by = o.promotion?.confirmBy;
  return by ? t("confirmBy", { date: dayNumeric(by) }) : t("saleUntil", { date: dayNumeric(o.promotion?.endsAt ?? o.sale.endsAt) });
}
