import React, { useState, useEffect, useMemo } from 'react';
import {
  Key, WashingMachine, Wind, Phone, Search, CheckCircle2,
  MessageCircle, AlertCircle, Calendar, Plus, Trash2, UserCheck,
  RefreshCw, Users, X, LifeBuoy, Briefcase, HeartHandshake, ArrowLeft, History, ArrowRightLeft
} from 'lucide-react';
import { supabase } from './supabase';

const normalizePhone = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('380') && digits.length === 12) return digits;
  if (digits.startsWith('0') && digits.length === 10) return '38' + digits;
  if (digits.length === 9) return '380' + digits;
  return digits;
};

const formatTime = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
};

const formatDateShort = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Сьогодні';
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Вчора';
  return d.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' });
};

const timeAgo = (iso) => {
  if (!iso) return '';
  const diffMin = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 60) return `${diffMin} хв тому`;
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return `${h} год ${m > 0 ? m + ' хв ' : ''}тому`;
};

const RELATIONS = ['Дружина', 'Чоловік', 'Дитина', 'Мама', 'Тато', 'Брат / Сестра', 'Родич'];

export default function App() {
  const tg = window.Telegram?.WebApp;
  const tgUser = tg?.initDataUnsafe?.user;

  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [keyStatus, setKeyStatus] = useState(null);
  const [keyHistory, setKeyHistory] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [nowTick, setNowTick] = useState(Date.now());

  // Навігація основного екрана: 'queue' (черга) | 'history' (історія)
  const [mainView, setMainView] = useState('queue');
  const [historyFilter, setHistoryFilter] = useState('machines'); // 'machines' | 'key'

  // Стан онбордингу
  const [authStep, setAuthStep] = useState('phone');
  const [enteredPhone, setEnteredPhone] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [matchedEmployee, setMatchedEmployee] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [authError, setAuthError] = useState('');

  // Реєстрація члена сім'ї
  const [regFamName, setRegFamName] = useState('');
  const [regFamPhone, setRegFamPhone] = useState('');
  const [regFamRoom, setRegFamRoom] = useState('');
  const [regFamRelation, setRegFamRelation] = useState('Дружина');
  const [regSponsorId, setRegSponsorId] = useState('');
  const [sponsorSearch, setSponsorSearch] = useState('');

  // Модалка додавання сім'ї
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [famName, setFamName] = useState('');
  const [famPhone, setFamPhone] = useState('');
  const [famRoom, setFamRoom] = useState('');
  const [famRelation, setFamRelation] = useState('Дружина');
  const [famError, setFamError] = useState('');

  // Черга
  const [activeTab, setActiveTab] = useState('washer');
  const [selectedDay, setSelectedDay] = useState('today');
  const [startTimeInput, setStartTimeInput] = useState('14:00');
  const [durationHours, setDurationHours] = useState(1.5);
  const [bookingMsg, setBookingMsg] = useState(null);
  const [busyAction, setBusyAction] = useState(false);

  // Отримуємо підпис родинного зв'язку окремим рядком (щоб не обрізалося!)
  const getRelationSubtitle = (person) => {
    if (!person || !person.related_to_id || !person.relation_label) return null;
    const sponsor = employees.find((e) => e.id === person.related_to_id);
    if (sponsor) {
      return `${person.relation_label} — ${sponsor.full_name}`;
    }
    return person.relation_label;
  };

  // Отримуємо фото людини (або фото її чоловіка/дружини як резерв, якщо своє приховане)
  const getPersonAvatar = (person) => {
    if (!person) return null;
    if (person.photo_url) return person.photo_url;
    if (person.related_to_id) {
      const sponsor = employees.find((e) => e.id === person.related_to_id);
      if (sponsor?.photo_url) return sponsor.photo_url;
    }
    return null;
  };

  const formatPersonInline = (person) => {
    if (!person) return '';
    const rel = getRelationSubtitle(person);
    return rel ? `${person.full_name} (${rel})` : person.full_name;
  };

  const coreEmployees = useMemo(
    () => employees.filter((e) => !e.related_to_id),
    [employees]
  );

  // Оновлюємо поточний час кожні 30 сек для автоматичного переходу в історію
  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (tg) {
      tg.ready();
      tg.expand();
    }
    loadAllData();

    const channel = supabase
      .channel('wash-room-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'key_status' }, fetchKeyStatus)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'key_history' }, fetchKeyHistory)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, fetchBookings)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'employees' }, fetchEmployees)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    await Promise.all([fetchEmployees(), fetchKeyStatus(), fetchKeyHistory(), fetchBookings()]);
    setLoading(false);
  };

  const fetchEmployees = async () => {
    const { data } = await supabase.from('employees').select('*').order('full_name');
    if (data) {
      setEmployees(data);
      const savedId = localStorage.getItem('ee_employee_id');
      const found = data.find(
        (e) => (tgUser?.id && e.tg_id === tgUser.id) || (savedId && e.id === savedId)
      );
      if (found && found.room_number) {
        setCurrentUser(found);
        // Оновлюємо аватарку та username при кожному вході, якщо вони змінилися в ТГ
        if (tgUser && (tgUser.photo_url !== found.photo_url || tgUser.username !== found.username)) {
          supabase
            .from('employees')
            .update({
              photo_url: tgUser.photo_url || found.photo_url,
              username: tgUser.username || found.username,
            })
            .eq('id', found.id)
            .then();
        }
      } else if (found && !found.room_number) {
        setMatchedEmployee(found);
        setAuthStep('room');
      }
    }
  };

  const fetchKeyStatus = async () => {
    const { data } = await supabase
      .from('key_status')
      .select('*, holder:employees(*)')
      .eq('id', 1)
      .single();
    if (data) setKeyStatus(data);
  };

  const fetchKeyHistory = async () => {
    const { data } = await supabase
      .from('key_history')
      .select('*, employee:employees!key_history_employee_id_fkey(*), prev_holder:employees!key_history_previous_holder_id_fkey(*)')
      .order('created_at', { ascending: false })
      .limit(40);
    if (data) setKeyHistory(data);
  };

  const fetchBookings = async () => {
    // Завантажуємо записи за останні 7 днів + всі майбутні (для історії та графіка)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const { data } = await supabase
      .from('bookings')
      .select('*, employee:employees(*)')
      .gte('end_time', sevenDaysAgo.toISOString())
      .order('start_time', { ascending: true });
    if (data) setBookings(data);
  };

  // --- АВТОРИЗАЦІЯ ---
  const processPhoneNumber = (rawPhone) => {
    setAuthError('');
    const norm = normalizePhone(rawPhone);
    setEnteredPhone(norm);
    setRegFamPhone(norm);

    const found = employees.find((e) => normalizePhone(e.phone) === norm);
    if (found) {
      setMatchedEmployee(found);
      setRoomInput(found.room_number || '');
      setAuthStep('room');
    } else {
      setAuthStep('choose_role');
    }
  };

  const handleTelegramContact = () => {
    if (tg && tg.requestContact) {
      tg.requestContact((sent, event) => {
        const phone = event?.responseUnsafe?.contact?.phone_number;
        if (sent && phone) {
          processPhoneNumber(phone);
        } else {
          setAuthError('Не вдалося отримати контакт. Введи номер вручну або продовжуй без номера.');
        }
      });
    } else {
      setAuthError('Відкрий додаток у Telegram або введи номер нижче для тесту.');
    }
  };

  const handleFinishOnboarding = async (e) => {
    e.preventDefault();
    if (!roomInput.trim() || !matchedEmployee) return;
    setBusyAction(true);

    const updates = {
      room_number: roomInput.trim(),
      tg_id: tgUser?.id || matchedEmployee.tg_id || null,
      username: tgUser?.username || matchedEmployee.username || null,
      photo_url: tgUser?.photo_url || matchedEmployee.photo_url || null,
      updated_at: new Date().toISOString(),
    };

    if (enteredPhone && enteredPhone.length >= 10) {
      updates.phone = enteredPhone;
    }

    const { data, error } = await supabase
      .from('employees')
      .update(updates)
      .eq('id', matchedEmployee.id)
      .select()
      .single();

    setBusyAction(false);
    if (error) {
      setAuthError('Помилка збереження: ' + error.message);
      return;
    }
    localStorage.setItem('ee_employee_id', data.id);
    setCurrentUser(data);
  };

  const handleFamilySelfRegister = async (e) => {
    e.preventDefault();
    setAuthError('');

    const normPhone = normalizePhone(regFamPhone || enteredPhone);
    if (!regFamName.trim() || !regFamRoom.trim() || !regSponsorId || normPhone.length < 10) {
      setAuthError('Заповни всі поля, коректний номер телефону та обери співробітника EE.');
      return;
    }

    setBusyAction(true);
    const { data, error } = await supabase
      .from('employees')
      .insert({
        full_name: regFamName.trim(),
        phone: normPhone,
        room_number: regFamRoom.trim(),
        related_to_id: regSponsorId,
        relation_label: regFamRelation,
        tg_id: tgUser?.id || null,
        username: tgUser?.username || null,
        photo_url: tgUser?.photo_url || null,
      })
      .select()
      .single();

    setBusyAction(false);
    if (error) {
      if (error.code === '23505') {
        setAuthError('Цей номер телефону вже зареєстрований. Спробуй увійти за номером.');
      } else {
        setAuthError('Помилка реєстрації: ' + error.message);
      }
      return;
    }

    localStorage.setItem('ee_employee_id', data.id);
    await fetchEmployees();
    setCurrentUser(data);
  };

  // --- ДОДАВАННЯ ЧЛЕНА СІМ'Ї З ПРОФІЛЮ ---
  const openFamilyModal = () => {
    setFamName('');
    setFamPhone('');
    setFamRoom(currentUser?.room_number || '');
    setFamRelation('Дружина');
    setFamError('');
    setShowFamilyModal(true);
  };

  const handleAddFamilyMember = async (e) => {
    e.preventDefault();
    setFamError('');
    if (!famName.trim() || !famPhone.trim() || !famRoom.trim()) {
      setFamError('Заповни всі поля');
      return;
    }

    const normPhone = normalizePhone(famPhone);
    if (normPhone.length < 10) {
      setFamError('Вкажи коректний номер телефону');
      return;
    }

    setBusyAction(true);
    const { error } = await supabase.from('employees').insert({
      full_name: famName.trim(),
      phone: normPhone,
      room_number: famRoom.trim(),
      related_to_id: currentUser.related_to_id || currentUser.id,
      relation_label: famRelation,
    });
    setBusyAction(false);

    if (error) {
      if (error.code === '23505') {
        setFamError('Цей номер телефону вже є в базі.');
      } else {
        setFamError('Помилка додавання: ' + error.message);
      }
      return;
    }

    await fetchEmployees();
    setShowFamilyModal(false);
  };

  // --- ДІЇ З КЛЮЧЕМ + ЗАПИС В ІСТОРІЮ ---
  const handleTakeKey = async () => {
    if (!currentUser || busyAction) return;
    setBusyAction(true);

    const isIntercept = keyStatus?.is_taken && keyStatus?.holder_id && keyStatus.holder_id !== currentUser.id;
    const prevHolderId = isIntercept ? keyStatus.holder_id : null;

    await Promise.all([
      supabase
        .from('key_status')
        .update({
          is_taken: true,
          holder_id: currentUser.id,
          taken_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1),
      supabase.from('key_history').insert({
        employee_id: currentUser.id,
        action: isIntercept ? 'intercepted' : 'taken',
        previous_holder_id: prevHolderId,
      }),
    ]);

    await Promise.all([fetchKeyStatus(), fetchKeyHistory()]);
    setBusyAction(false);
  };

  const handleReturnKey = async () => {
    if (!currentUser || busyAction) return;
    setBusyAction(true);

    await Promise.all([
      supabase
        .from('key_status')
        .update({
          is_taken: false,
          holder_id: null,
          taken_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1),
      supabase.from('key_history').insert({
        employee_id: currentUser.id,
        action: 'returned',
      }),
    ]);

    await Promise.all([fetchKeyStatus(), fetchKeyHistory()]);
    setBusyAction(false);
  };

  // --- БРОНЮВАННЯ ---
  const handleCreateBooking = async (e) => {
    e.preventDefault();
    setBookingMsg(null);
    if (!currentUser || busyAction) return;

    const [hh, mm] = startTimeInput.split(':').map(Number);
    const start = new Date();
    if (selectedDay === 'tomorrow') start.setDate(start.getDate() + 1);
    start.setHours(hh, mm, 0, 0);

    const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);

    if (end.getTime() <= Date.now()) {
      setBookingMsg({
        type: 'error',
        text: 'Цей час уже минув. Обери актуальний час.',
      });
      return;
    }

    const conflict = bookings.find(
      (b) =>
        b.resource === activeTab &&
        new Date(b.start_time) < end &&
        new Date(b.end_time) > start
    );

    if (conflict) {
      setBookingMsg({
        type: 'error',
        text: `Час перетинається з бронюванням: ${formatPersonInline(conflict.employee)} (${formatTime(conflict.start_time)}–${formatTime(conflict.end_time)})`,
      });
      return;
    }

    setBusyAction(true);
    const { error } = await supabase.from('bookings').insert({
      resource: activeTab,
      employee_id: currentUser.id,
      start_time: start.toISOString(),
      end_time: end.toISOString(),
    });
    setBusyAction(false);

    if (error) {
      setBookingMsg({ type: 'error', text: 'Помилка бронювання: ' + error.message });
    } else {
      setBookingMsg({ type: 'success', text: 'Слот успішно заброньовано!' });
      fetchBookings();
    }
  };

  const handleCancelBooking = async (id) => {
    await supabase.from('bookings').delete().eq('id', id);
    fetchBookings();
  };

  // Тільки АКТИВНІ та МАЙБУТНІ слоти для графіка (ті, що минули, йдуть в історію)
  const activeScheduleBookings = useMemo(() => {
    const target = new Date(nowTick);
    if (selectedDay === 'tomorrow') target.setDate(target.getDate() + 1);
    const targetDateStr = target.toDateString();

    return bookings.filter(
      (b) =>
        b.resource === activeTab &&
        new Date(b.start_time).toDateString() === targetDateStr &&
        new Date(b.end_time).getTime() > nowTick
    );
  }, [bookings, activeTab, selectedDay, nowTick]);

  // ІСТОРІЯ замовлень (усі слоти, час яких уже минув, від нових до старих)
  const completedBookingsHistory = useMemo(() => {
    return bookings
      .filter((b) => new Date(b.end_time).getTime() <= nowTick)
      .sort((a, b) => new Date(b.end_time).getTime() - new Date(a.end_time).getTime());
  }, [bookings, nowTick]);

  const currentActiveMachineBooking = useMemo(() => {
    return bookings.find(
      (b) =>
        b.resource === activeTab &&
        new Date(b.start_time).getTime() <= nowTick &&
        new Date(b.end_time).getTime() > nowTick
    );
  }, [bookings, activeTab, nowTick]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3F5F7] flex items-center justify-center text-[#3D4552] text-sm">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-[#EA5C0B]" />
        Завантаження EE Wash Room...
      </div>
    );
  }

  // --- ЕКРАН ОНБОРДИНГУ ---
  if (!currentUser) {
    const filteredCoreEmployees = coreEmployees.filter((e) =>
      e.full_name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    const filteredSponsors = coreEmployees.filter((e) =>
      e.full_name.toLowerCase().includes(sponsorSearch.toLowerCase())
    );
    const selectedSponsorObj = coreEmployees.find((e) => e.id === regSponsorId);

    return (
      <div className="min-h-screen bg-[#F3F5F7] p-4 flex flex-col justify-center max-w-md mx-auto">
        <div className="bg-white rounded-2xl shadow-sm border border-[#C2CCDB] p-6">
          <div className="flex items-center gap-3 mb-5">
            <img
              src="/logo.png"
              alt="Elementum Energy"
              className="w-12 h-12 rounded-xl object-cover shadow-xs"
            />
            <div>
              <h1 className="text-lg font-bold text-[#31313D] leading-tight">EE Wash Room</h1>
              <p className="text-xs text-[#3D4552] mt-0.5">
                Побутова кімната • Elementum Energy
              </p>
            </div>
          </div>

          {authStep === 'phone' && (
            <div className="space-y-4">
              <button
                onClick={handleTelegramContact}
                className="w-full py-3 px-4 bg-[#EA5C0B] hover:bg-[#31313D] text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition"
              >
                <Phone className="w-4 h-4" />
                Поділитися номером телефону
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-[#C2CCDB]"></div>
                <span className="flex-shrink mx-3 text-[11px] text-[#9299A2]">або введи вручну</span>
                <div className="flex-grow border-t border-[#C2CCDB]"></div>
              </div>

              <div className="flex gap-2">
                <input
                  type="tel"
                  placeholder="+380671234567"
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                  className="flex-1 px-3 py-2.5 border border-[#C2CCDB] rounded-xl text-xs text-[#31313D] focus:outline-none focus:border-[#EA5C0B]"
                />
                <button
                  onClick={() => processPhoneNumber(manualPhone)}
                  className="px-4 py-2.5 bg-[#31313D] hover:bg-[#EA5C0B] text-white text-xs font-bold rounded-xl transition"
                >
                  Далі
                </button>
              </div>

              <button
                onClick={() => {
                  setAuthError('');
                  setAuthStep('choose_role');
                }}
                className="w-full text-center text-[11px] text-[#3764B0] underline pt-2"
              >
                Мого номера немає у списку — продовжити
              </button>
            </div>
          )}

          {authStep === 'choose_role' && (
            <div className="space-y-3">
              <button
                onClick={() => {
                  setAuthError('');
                  setAuthStep('phone');
                }}
                className="inline-flex items-center gap-1 text-[11px] text-[#3D4552] hover:text-[#EA5C0B] mb-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Назад
              </button>

              <p className="text-xs font-bold text-[#31313D]">
                Номер {enteredPhone ? `+${enteredPhone}` : ''} не знайдено в базі. Обери свій статус:
              </p>

              <button
                onClick={() => {
                  setAuthError('');
                  setAuthStep('select_employee');
                }}
                className="w-full p-4 rounded-xl border-2 border-[#C2CCDB] hover:border-[#EA5C0B] bg-[#F3F5F7]/50 hover:bg-[#EFB548]/15 text-left transition flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#31313D] text-white flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#31313D]">Я працівник EE</div>
                  <div className="text-[11px] text-[#3D4552] mt-0.5">
                    Знайти своє ПІБ у списку співробітників компанії
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  setAuthError('');
                  setRegFamPhone(enteredPhone || manualPhone);
                  setAuthStep('family_register');
                }}
                className="w-full p-4 rounded-xl border-2 border-[#C2CCDB] hover:border-[#EA5C0B] bg-[#F3F5F7]/50 hover:bg-[#EFB548]/15 text-left transition flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EA5C0B] text-white flex items-center justify-center shrink-0">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#31313D]">Я не працюю в EE</div>
                  <div className="text-[11px] text-[#3D4552] mt-0.5">
                    Член сім'ї або родич співробітника компанії
                  </div>
                </div>
              </button>
            </div>
          )}

          {authStep === 'select_employee' && (
            <div className="space-y-3">
              <button
                onClick={() => setAuthStep('choose_role')}
                className="inline-flex items-center gap-1 text-[11px] text-[#3D4552] hover:text-[#EA5C0B]"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Назад
              </button>
              <p className="text-xs font-bold text-[#31313D]">
                Обери себе зі списку співробітників EE:
              </p>
              <div className="relative">
                <Search className="w-4 h-4 text-[#9299A2] absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Пошук за прізвищем або ім'ям..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-[#C2CCDB] rounded-xl text-xs focus:outline-none focus:border-[#EA5C0B]"
                />
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-[#E0E5EB] border border-[#C2CCDB] rounded-xl">
                {filteredCoreEmployees.map((emp) => (
                  <button
                    key={emp.id}
                    onClick={() => {
                      setMatchedEmployee(emp);
                      setRoomInput(emp.room_number || '');
                      setAuthStep('room');
                    }}
                    className="w-full text-left px-3 py-2.5 hover:bg-[#EFB548]/25 text-xs text-[#31313D] flex items-center justify-between gap-2"
                  >
                    <span>{emp.full_name}</span>
                    {emp.room_number && (
                      <span className="text-[11px] text-[#9299A2] shrink-0">кімн. {emp.room_number}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {authStep === 'family_register' && (
            <form onSubmit={handleFamilySelfRegister} className="space-y-3">
              <button
                type="button"
                onClick={() => setAuthStep('choose_role')}
                className="inline-flex items-center gap-1 text-[11px] text-[#3D4552] hover:text-[#EA5C0B]"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Назад
              </button>

              <p className="text-xs font-bold text-[#31313D]">Реєстрація члена сім'ї</p>

              <div>
                <label className="block text-[11px] font-bold text-[#31313D] mb-1">
                  Твоє ім'я та прізвище
                </label>
                <input
                  type="text"
                  required
                  placeholder="Наприклад: Іванка Савюк"
                  value={regFamName}
                  onChange={(e) => setRegFamName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#C2CCDB] rounded-xl text-xs focus:outline-none focus:border-[#EA5C0B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#31313D] mb-1">
                    Номер телефону
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+380..."
                    value={regFamPhone}
                    onChange={(e) => setRegFamPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-[#C2CCDB] rounded-xl text-xs bg-[#F3F5F7] focus:bg-white focus:outline-none focus:border-[#EA5C0B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#31313D] mb-1">
                    Номер кімнати
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="204"
                    value={regFamRoom}
                    onChange={(e) => setRegFamRoom(e.target.value)}
                    className="w-full px-3 py-2 border border-[#C2CCDB] rounded-xl text-xs focus:outline-none focus:border-[#EA5C0B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#31313D] mb-1">
                  Ким ти доводишся співробітнику EE?
                </label>
                <select
                  value={regFamRelation}
                  onChange={(e) => setRegFamRelation(e.target.value)}
                  className="w-full px-3 py-2 border border-[#C2CCDB] rounded-xl text-xs bg-white focus:outline-none focus:border-[#EA5C0B]"
                >
                  {RELATIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#31313D] mb-1">
                  Обери співробітника EE (родинний зв'язок):
                </label>
                {selectedSponsorObj ? (
                  <div className="p-2.5 bg-[#EFB548]/25 border border-[#EA5C0B] rounded-xl flex items-center justify-between text-xs">
                    <span className="font-bold text-[#31313D]">{selectedSponsorObj.full_name}</span>
                    <button
                      type="button"
                      onClick={() => setRegSponsorId('')}
                      className="text-[11px] text-[#3764B0] underline"
                    >
                      Змінити
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#9299A2] absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        placeholder="Пошук співробітника..."
                        value={sponsorSearch}
                        onChange={(e) => setSponsorSearch(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 border border-[#C2CCDB] rounded-xl text-xs focus:outline-none focus:border-[#EA5C0B]"
                      />
                    </div>
                    <div className="max-h-36 overflow-y-auto divide-y divide-[#E0E5EB] border border-[#C2CCDB] rounded-xl">
                      {filteredSponsors.map((emp) => (
                        <button
                          type="button"
                          key={emp.id}
                          onClick={() => {
                            setRegSponsorId(emp.id);
                            if (!regFamRoom && emp.room_number) {
                              setRegFamRoom(emp.room_number);
                            }
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-[#EFB548]/25 text-xs text-[#31313D]"
                        >
                          {emp.full_name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {selectedSponsorObj && (
                <p className="text-[10px] text-[#3D4552] bg-[#F3F5F7] p-2 rounded-lg">
                  У додатку відображатиметься як:{' '}
                  <strong className="text-[#31313D]">
                    {regFamName.trim() || "Ім'я"} ({regFamRelation} — {selectedSponsorObj.full_name})
                  </strong>
                </p>
              )}

              <button
                type="submit"
                disabled={busyAction}
                className="w-full py-3 bg-[#EA5C0B] hover:bg-[#31313D] text-white text-xs font-bold rounded-xl transition"
              >
                {busyAction ? 'Реєстрація...' : 'Завершити та увійти'}
              </button>
            </form>
          )}

          {authStep === 'room' && matchedEmployee && (
            <form onSubmit={handleFinishOnboarding} className="space-y-4">
              <div className="p-3 bg-[#EFB548]/25 border border-[#EA5C0B]/40 rounded-xl flex items-center gap-3">
                <UserCheck className="w-5 h-5 text-[#EA5C0B] shrink-0" />
                <div>
                  <div className="text-[11px] text-[#EA5C0B] font-bold">Знайдено у списку</div>
                  <div className="font-bold text-[#31313D] text-xs">{formatPersonInline(matchedEmployee)}</div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#31313D] mb-1">
                  Вкажи номер твоєї кімнати:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Наприклад: 204"
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value)}
                  className="w-full px-3 py-2.5 border border-[#C2CCDB] rounded-xl text-xs focus:outline-none focus:border-[#EA5C0B]"
                />
              </div>

              <button
                type="submit"
                disabled={busyAction}
                className="w-full py-3 bg-[#EA5C0B] hover:bg-[#31313D] text-white text-xs font-bold rounded-xl transition"
              >
                {busyAction ? 'Збереження...' : 'Продовжити'}
              </button>
            </form>
          )}

          {authError && (
            <p className="mt-3 text-xs text-[#D00000] bg-[#D00000]/10 border border-[#D00000]/30 p-2.5 rounded-lg">
              {authError}
            </p>
          )}

          <div className="mt-6 pt-4 border-t border-[#E0E5EB] flex items-center justify-center">
            <a
              href="https://t.me/y_uurih"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] text-[#3D4552] hover:text-[#EA5C0B] transition"
            >
              <LifeBuoy className="w-3.5 h-3.5 text-[#EA5C0B]" />
              Зв'язатися з підтримкою (@y_uurih)
            </a>
          </div>
        </div>
      </div>
    );
  }

  // --- ГОЛОВНИЙ ЕКРАН ---
  const isKeyMine = keyStatus?.is_taken && keyStatus?.holder_id === currentUser.id;
  const holder = keyStatus?.holder;
  const holderAvatar = getPersonAvatar(holder);
  const holderRelation = getRelationSubtitle(holder);
  const currentUserAvatar = getPersonAvatar(currentUser);

  return (
    <div className="min-h-screen bg-[#F3F5F7] pb-8 max-w-md mx-auto text-[#31313D] flex flex-col">
      {/* Шапка профілю */}
      <header className="bg-[#31313D] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          {currentUserAvatar ? (
            <img
              src={currentUserAvatar}
              alt=""
              className="w-9 h-9 rounded-full object-cover border-2 border-[#EA5C0B] shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#EA5C0B] text-white font-bold flex items-center justify-center text-xs shrink-0">
              {currentUser.full_name.slice(0, 2)}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-xs font-bold text-white leading-tight truncate">
              {currentUser.full_name}
            </div>
            <div className="text-[11px] text-[#C2CCDB] truncate">
              {getRelationSubtitle(currentUser) ? `${getRelationSubtitle(currentUser)} • ` : ''}
              Кімн. №{currentUser.room_number}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={openFamilyModal}
            className="text-[11px] bg-[#EA5C0B] hover:bg-[#EA5C0B]/90 text-white font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition"
          >
            <Users className="w-3.5 h-3.5" />
            + Сім'я
          </button>
          <button
            onClick={() => {
              setMatchedEmployee(currentUser);
              setRoomInput(currentUser.room_number || '');
              setAuthStep('room');
              setCurrentUser(null);
            }}
            className="text-[11px] text-[#C2CCDB] hover:text-white px-2 py-1.5 rounded-lg border border-[#9299A2]/40 transition"
          >
            Кімн.
          </button>
        </div>
      </header>

      <main className="p-4 space-y-4 flex-1">
        {/* БЛОК 1: СТАТУС КЛЮЧА */}
        <section className="bg-white rounded-2xl border border-[#C2CCDB] p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Key className="w-5 h-5 text-[#EA5C0B]" />
              <h2 className="font-bold text-sm text-[#31313D]">Ключ від побутової</h2>
            </div>
            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                keyStatus?.is_taken
                  ? 'bg-[#EA5C0B]/15 text-[#EA5C0B]'
                  : 'bg-[#CBDCD7]/60 text-[#063025]'
              }`}
            >
              {keyStatus?.is_taken ? 'На руках' : 'На рецепції'}
            </span>
          </div>

          {!keyStatus?.is_taken ? (
            <div className="space-y-3">
              <p className="text-xs text-[#3D4552]">
                Ключ зараз має бути на рецепції. Візьми його та відміть у додатку.
              </p>
              <button
                onClick={handleTakeKey}
                disabled={busyAction}
                className="w-full py-3 bg-[#EA5C0B] hover:bg-[#31313D] text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
              >
                <Key className="w-4 h-4" />
                Я взяв(ла) ключ
              </button>
              <div className="text-center">
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(' ')}&text=${encodeURIComponent(
                    'Хто зараз з ключем від побутової кімнати? На рецепції його немає 🙏'
                  )}`}
                  className="text-[11px] text-[#3764B0] hover:underline"
                >
                  Ключа немає на рецепції? Написати в групу
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3 bg-[#F3F5F7] border border-[#E0E5EB] rounded-xl flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  {holderAvatar ? (
                    <img
                      src={holderAvatar}
                      alt=""
                      className="w-10 h-10 rounded-full object-cover border border-[#EA5C0B]/40 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#EA5C0B]/20 text-[#EA5C0B] font-bold flex items-center justify-center text-xs shrink-0">
                      {holder?.full_name?.slice(0, 2)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-[#31313D] leading-snug">
                      {holder?.full_name}
                    </div>
                    {holderRelation && (
                      <div className="text-[11px] font-semibold text-[#EA5C0B] leading-tight mt-0.5">
                        {holderRelation}
                      </div>
                    )}
                    <div className="text-[11px] text-[#3D4552] mt-0.5">
                      Кімната №{holder?.room_number} • {timeAgo(keyStatus.taken_at)}
                    </div>
                  </div>
                </div>

                {!isKeyMine && (holder?.username || holder?.tg_id) && (
                  <a
                    href={
                      holder.username
                        ? `https://t.me/${holder.username}`
                        : `tg://user?id=${holder.tg_id}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 bg-[#3764B0] text-white rounded-xl hover:bg-[#2C3056] transition shrink-0"
                    title="Написати в Telegram"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                )}
              </div>

              {isKeyMine ? (
                <button
                  onClick={handleReturnKey}
                  disabled={busyAction}
                  className="w-full py-3 bg-[#31313D] hover:bg-[#EA5C0B] text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#019F6A]" />
                  Повернув(ла) ключ на рецепцію
                </button>
              ) : (
                <button
                  onClick={handleTakeKey}
                  disabled={busyAction}
                  className="w-full py-2.5 bg-[#EFB548]/35 hover:bg-[#EFB548]/60 text-[#31313D] border border-[#EA5C0B]/40 text-xs font-bold rounded-xl transition"
                >
                  Ключ вже у мене (перехопити)
                </button>
              )}
            </div>
          )}
        </section>

        {/* ПЕРЕМИКАЧ: АКТУАЛЬНИЙ ГРАФІК / ІСТОРІЯ */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#E0E5EB] p-1 rounded-xl">
          <button
            onClick={() => setMainView('queue')}
            className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              mainView === 'queue'
                ? 'bg-[#31313D] text-white shadow-xs'
                : 'text-[#3D4552] hover:text-[#31313D]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Актуальний графік
          </button>
          <button
            onClick={() => setMainView('history')}
            className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              mainView === 'history'
                ? 'bg-[#31313D] text-white shadow-xs'
                : 'text-[#3D4552] hover:text-[#31313D]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Історія
          </button>
        </div>

        {mainView === 'queue' ? (
          /* БЛОК 2А: ЧЕРГА НА ПРАЛКУ ТА СУШКУ */
          <section className="bg-white rounded-2xl border border-[#C2CCDB] p-4 shadow-xs space-y-4">
            <div className="grid grid-cols-2 gap-1.5 bg-[#E0E5EB] p-1 rounded-xl">
              <button
                onClick={() => {
                  setActiveTab('washer');
                  setBookingMsg(null);
                }}
                className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'washer'
                    ? 'bg-[#EA5C0B] text-white shadow-xs'
                    : 'text-[#3D4552] hover:text-[#31313D]'
                }`}
              >
                <WashingMachine className="w-4 h-4" />
                Пральна машинка
              </button>
              <button
                onClick={() => {
                  setActiveTab('dryer');
                  setBookingMsg(null);
                }}
                className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'dryer'
                    ? 'bg-[#3764B0] text-white shadow-xs'
                    : 'text-[#3D4552] hover:text-[#31313D]'
                }`}
              >
                <Wind className="w-4 h-4" />
                Сушка
              </button>
            </div>

            {/* Статус техніки зараз */}
            <div
              className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                currentActiveMachineBooking
                  ? 'bg-[#EFB548]/30 border-[#EA5C0B]/50 text-[#31313D]'
                  : 'bg-[#CBDCD7]/50 border-[#508B7C] text-[#063025]'
              }`}
            >
              {currentActiveMachineBooking ? (
                <div>
                  <div className="font-bold">
                    Зараз зайнято до {formatTime(currentActiveMachineBooking.end_time)}
                  </div>
                  <div className="text-[11px] text-[#3D4552] mt-0.5">
                    {formatPersonInline(currentActiveMachineBooking.employee)} (кімн.{' '}
                    {currentActiveMachineBooking.employee?.room_number})
                  </div>
                </div>
              ) : (
                <div className="font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#019F6A]" />
                  Зараз вільно
                </div>
              )}
            </div>

            {/* Форма бронювання */}
            <form onSubmit={handleCreateBooking} className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#31313D] flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#EA5C0B]" />
                  Забронювати слот
                </span>
                <div className="flex gap-1 bg-[#E0E5EB] p-0.5 rounded-lg text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSelectedDay('today')}
                    className={`px-2.5 py-1 rounded-md font-bold transition ${
                      selectedDay === 'today' ? 'bg-white text-[#31313D] shadow-xs' : 'text-[#3D4552]'
                    }`}
                  >
                    Сьогодні
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDay('tomorrow')}
                    className={`px-2.5 py-1 rounded-md font-bold transition ${
                      selectedDay === 'tomorrow' ? 'bg-white text-[#31313D] shadow-xs' : 'text-[#3D4552]'
                    }`}
                  >
                    Завтра
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-[#3D4552] mb-1">Початок</label>
                  <input
                    type="time"
                    required
                    value={startTimeInput}
                    onChange={(e) => setStartTimeInput(e.target.value)}
                    className="w-full px-3 py-2 border border-[#C2CCDB] rounded-xl text-xs bg-white text-[#31313D] focus:outline-none focus:border-[#EA5C0B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#3D4552] mb-1">Тривалість</label>
                  <div className="grid grid-cols-3 gap-1">
                    {[1, 1.5, 2].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setDurationHours(h)}
                        className={`py-2 rounded-xl text-[11px] font-bold border transition ${
                          durationHours === h
                            ? 'bg-[#31313D] text-white border-[#31313D]'
                            : 'bg-white text-[#31313D] border-[#C2CCDB]'
                        }`}
                      >
                        +{h} г
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={busyAction}
                className={`w-full py-2.5 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
                  activeTab === 'washer'
                    ? 'bg-[#EA5C0B] hover:bg-[#31313D]'
                    : 'bg-[#3764B0] hover:bg-[#31313D]'
                }`}
              >
                <Plus className="w-4 h-4" />
                Записатися в чергу
              </button>

              {bookingMsg && (
                <div
                  className={`p-2.5 rounded-xl text-xs flex items-start gap-2 ${
                    bookingMsg.type === 'error'
                      ? 'bg-[#D00000]/10 text-[#D00000] border border-[#D00000]/30'
                      : 'bg-[#CBDCD7]/60 text-[#063025] border border-[#508B7C]'
                  }`}
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{bookingMsg.text}</span>
                </div>
              )}
            </form>

            {/* Список актуальних бронювань */}
            <div className="pt-2 border-t border-[#E0E5EB]">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#9299A2] mb-2">
                Актуальний розклад на {selectedDay === 'today' ? 'сьогодні' : 'завтра'} ({activeScheduleBookings.length})
              </h3>

              {activeScheduleBookings.length === 0 ? (
                <p className="text-xs text-[#9299A2] text-center py-4">
                  Актуальних записів немає — все вільно
                </p>
              ) : (
                <div className="space-y-2">
                  {activeScheduleBookings.map((b) => {
                    const isMine = b.employee_id === currentUser.id;
                    const personAvatar = getPersonAvatar(b.employee);
                    const relSubtitle = getRelationSubtitle(b.employee);

                    return (
                      <div
                        key={b.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                          isMine
                            ? 'bg-[#EFB548]/25 border-[#EA5C0B]/50'
                            : 'bg-[#F3F5F7] border-[#E0E5EB]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {personAvatar ? (
                            <img
                              src={personAvatar}
                              alt=""
                              className="w-9 h-9 rounded-full object-cover border border-[#C2CCDB] shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-[#31313D]/10 text-[#31313D] font-bold flex items-center justify-center text-[11px] shrink-0">
                              {b.employee?.full_name?.slice(0, 2)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="inline-block px-1.5 py-0.5 mb-1 bg-white border border-[#C2CCDB] rounded-md text-[10px] font-bold text-[#31313D]">
                              {formatTime(b.start_time)}–{formatTime(b.end_time)}
                            </div>
                            <div className="text-xs font-bold text-[#31313D] leading-snug">
                              {b.employee?.full_name}
                            </div>
                            {relSubtitle && (
                              <div className="text-[11px] font-semibold text-[#EA5C0B] leading-tight mt-0.5">
                                {relSubtitle}
                              </div>
                            )}
                            <div className="text-[11px] text-[#3D4552] mt-0.5">
                              Кімната №{b.employee?.room_number}
                            </div>
                          </div>
                        </div>

                        {isMine ? (
                          <button
                            onClick={() => handleCancelBooking(b.id)}
                            className="p-2 text-[#D00000] hover:bg-[#D00000]/10 rounded-lg transition shrink-0"
                            title="Скасувати бронь"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          (b.employee?.username || b.employee?.tg_id) && (
                            <a
                              href={
                                b.employee.username
                                  ? `https://t.me/${b.employee.username}`
                                  : `tg://user?id=${b.employee.tg_id}`
                              }
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 text-[#3764B0] hover:bg-[#3764B0]/10 rounded-lg shrink-0"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        ) : (
          /* БЛОК 2Б: ІСТОРІЯ (ТЕХНІКА ТА КЛЮЧ) */
          <section className="bg-white rounded-2xl border border-[#C2CCDB] p-4 shadow-xs space-y-4">
            <div className="grid grid-cols-2 gap-1.5 bg-[#E0E5EB] p-1 rounded-xl">
              <button
                onClick={() => setHistoryFilter('machines')}
                className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  historyFilter === 'machines'
                    ? 'bg-white text-[#31313D] shadow-xs'
                    : 'text-[#3D4552]'
                }`}
              >
                <WashingMachine className="w-3.5 h-3.5 text-[#EA5C0B]" />
                Пралка та Сушка
              </button>
              <button
                onClick={() => setHistoryFilter('key')}
                className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  historyFilter === 'key'
                    ? 'bg-white text-[#31313D] shadow-xs'
                    : 'text-[#3D4552]'
                }`}
              >
                <Key className="w-3.5 h-3.5 text-[#EA5C0B]" />
                Історія ключа
              </button>
            </div>

            {historyFilter === 'machines' ? (
              <div className="space-y-2.5">
                {completedBookingsHistory.length === 0 ? (
                  <p className="text-xs text-[#9299A2] text-center py-6">
                    Історія прання та сушки поки що порожня
                  </p>
                ) : (
                  completedBookingsHistory.map((b) => {
                    const isWasher = b.resource === 'washer';
                    const personAvatar = getPersonAvatar(b.employee);
                    const relSubtitle = getRelationSubtitle(b.employee);

                    return (
                      <div
                        key={b.id}
                        className={`p-3 rounded-xl border border-[#E0E5EB] border-l-4 flex items-center justify-between gap-2 ${
                          isWasher
                            ? 'bg-[#EA5C0B]/5 border-l-[#EA5C0B]'
                            : 'bg-[#3764B0]/5 border-l-[#3764B0]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {personAvatar ? (
                            <img
                              src={personAvatar}
                              alt=""
                              className="w-8 h-8 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#31313D]/10 text-[#31313D] font-bold flex items-center justify-center text-[10px] shrink-0">
                              {b.employee?.full_name?.slice(0, 2)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap mb-1">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md text-white inline-flex items-center gap-1 ${
                                  isWasher ? 'bg-[#EA5C0B]' : 'bg-[#3764B0]'
                                }`}
                              >
                                {isWasher ? (
                                  <>
                                    <WashingMachine className="w-3 h-3" /> Пралка
                                  </>
                                ) : (
                                  <>
                                    <Wind className="w-3 h-3" /> Сушка
                                  </>
                                )}
                              </span>
                              <span className="text-[11px] font-bold text-[#31313D]">
                                {formatDateShort(b.start_time)}, {formatTime(b.start_time)}–{formatTime(b.end_time)}
                              </span>
                            </div>

                            <div className="text-xs font-bold text-[#31313D]">
                              {b.employee?.full_name}
                            </div>
                            {relSubtitle && (
                              <div className="text-[10px] font-semibold text-[#EA5C0B]">
                                {relSubtitle}
                              </div>
                            )}
                            <div className="text-[11px] text-[#3D4552]">
                              Кімната №{b.employee?.room_number}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              /* ІСТОРІЯ КЛЮЧА */
              <div className="space-y-2">
                {keyHistory.length === 0 ? (
                  <p className="text-xs text-[#9299A2] text-center py-6">
                    Історія руху ключа поки що порожня
                  </p>
                ) : (
                  keyHistory.map((item) => {
                    const empAvatar = getPersonAvatar(item.employee);
                    const relSub = getRelationSubtitle(item.employee);

                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-[#F3F5F7] border border-[#E0E5EB] flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {empAvatar ? (
                            <img
                              src={empAvatar}
                              alt=""
                              className="w-8 h-8 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#31313D]/10 text-[#31313D] font-bold flex items-center justify-center text-[10px] shrink-0">
                              {item.employee?.full_name?.slice(0, 2)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              {item.action === 'taken' && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#EA5C0B]/15 text-[#EA5C0B]">
                                  Взяв(ла) ключ
                                </span>
                              )}
                              {item.action === 'returned' && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#CBDCD7]/70 text-[#063025]">
                                  Повернув(ла) на рецепцію
                                </span>
                              )}
                              {item.action === 'intercepted' && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#EFB548]/40 text-[#31313D] inline-flex items-center gap-1">
                                  <ArrowRightLeft className="w-2.5 h-2.5" /> Перехопив(ла) ключ
                                </span>
                              )}
                            </div>

                            <div className="text-xs font-bold text-[#31313D]">
                              {item.employee?.full_name}
                            </div>
                            {relSub && (
                              <div className="text-[10px] font-semibold text-[#EA5C0B]">
                                {relSub}
                              </div>
                            )}
                            {item.action === 'intercepted' && item.prev_holder && (
                              <div className="text-[10px] text-[#3D4552]">
                                Забрав у: {item.prev_holder.full_name}
                              </div>
                            )}
                            <div className="text-[10px] text-[#9299A2] mt-0.5">
                              Кімн. №{item.employee?.room_number} • {formatDateShort(item.created_at)} о{' '}
                              {formatTime(item.created_at)}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </section>
        )}
      </main>

      {/* ФУТЕР */}
      <footer className="px-4 pt-2 pb-4 flex items-center justify-between text-[11px] text-[#9299A2]">
        <div className="flex items-center gap-2">
          <img
            src="/logo.png"
            alt="Elementum Energy"
            className="w-5 h-5 rounded-md object-cover"
          />
          <span className="font-medium text-[#3D4552]">Elementum Energy</span>
        </div>

        <a
          href="https://t.me/y_uurih"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-[#3764B0] hover:text-[#EA5C0B] font-medium transition"
        >
          <LifeBuoy className="w-3.5 h-3.5" />
          Підтримка
        </a>
      </footer>

      {/* МОДАЛКА ДОДАВАННЯ ЧЛЕНА СІМ'Ї */}
      {showFamilyModal && (
        <div className="fixed inset-0 bg-[#31313D]/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#C2CCDB] w-full max-w-sm p-5 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#EA5C0B]" />
                <h3 className="text-sm font-bold text-[#31313D]">Додати члена сім'ї</h3>
              </div>
              <button
                onClick={() => setShowFamilyModal(false)}
                className="p-1 text-[#9299A2] hover:text-[#31313D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddFamilyMember} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[#31313D] mb-1">
                  Ім'я та прізвище
                </label>
                <input
                  type="text"
                  required
                  placeholder="Наприклад: Іванка Савюк"
                  value={famName}
                  onChange={(e) => setFamName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#C2CCDB] rounded-xl text-xs focus:outline-none focus:border-[#EA5C0B]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#31313D] mb-1">
                  Родинний зв'язок (хто вам ця людина)
                </label>
                <select
                  value={famRelation}
                  onChange={(e) => setFamRelation(e.target.value)}
                  className="w-full px-3 py-2 border border-[#C2CCDB] rounded-xl text-xs bg-white focus:outline-none focus:border-[#EA5C0B]"
                >
                  {RELATIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-[#9299A2] mt-1">
                  У списках відобразиться як:{' '}
                  <span className="text-[#31313D] font-bold">
                    {famName.trim() || "Ім'я"} ({famRelation} — {currentUser.full_name})
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#31313D] mb-1">
                    Телефон
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+380..."
                    value={famPhone}
                    onChange={(e) => setFamPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-[#C2CCDB] rounded-xl text-xs focus:outline-none focus:border-[#EA5C0B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#31313D] mb-1">
                    Номер кімнати
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="204"
                    value={famRoom}
                    onChange={(e) => setFamRoom(e.target.value)}
                    className="w-full px-3 py-2 border border-[#C2CCDB] rounded-xl text-xs focus:outline-none focus:border-[#EA5C0B]"
                  />
                </div>
              </div>

              {famError && (
                <p className="text-xs text-[#D00000] bg-[#D00000]/10 p-2 rounded-lg">{famError}</p>
              )}

              <button
                type="submit"
                disabled={busyAction}
                className="w-full py-2.5 bg-[#EA5C0B] hover:bg-[#31313D] text-white text-xs font-bold rounded-xl transition mt-2"
              >
                {busyAction ? 'Додавання...' : 'Зберегти в базу'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}