import React, { useState, useEffect, useMemo } from 'react';
import {
  Key, WashingMachine, Wind, Phone, Search, CheckCircle2,
  MessageCircle, AlertCircle, Calendar, Plus, Trash2, UserCheck,
  LifeBuoy, Briefcase, UserPlus, ArrowLeft, History, ArrowRightLeft, Trophy
} from 'lucide-react';
import { supabase } from './supabase';

const normalizePhone = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('380') && digits.length === 12) return digits;
  if (digits.startsWith('0') && digits.length === 10) return '38' + digits;
  if (digits.length === 9) return '380' + digits;
  return digits;
};

const extractRoomDigits = (room) => {
  if (!room) return '';
  return String(room).replace(/^4-/, '').replace(/\D/g, '').slice(0, 3);
};

const formatRoomStandard = (digits) => {
  const clean = String(digits || '').replace(/\D/g, '').slice(0, 3);
  return clean.length === 3 ? `4-${clean}` : '';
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

const SNOWFLAKES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 5.7 + 3) % 98}%`,
  size: i % 3 === 0 ? 5 : i % 2 === 0 ? 4 : 3,
  duration: `${10 + (i % 6) * 2.2}s`,
  delay: `-${(i * 1.4) % 10}s`,
  opacity: i % 2 === 0 ? 0.65 : 0.4,
}));

const LOADING_JOKES = [
  'Підкидаємо дров у сушку... 🔥',
  'Перевіряємо, чи не зникла друга шкарпетка... 🧦',
  'Шукаємо ключ у кишенях пуховика... 🔑',
  'Запускаємо хуртовину в барабані... ❄️',
  'Сортуємо червоні шкарпетки від білих светрів... 🎄',
];

function SnowfallOverlay() {
  return (
    <>
      <style>{`
        @keyframes eeSnowFall {
          0% {
            transform: translateY(-12px) translateX(0px);
          }
          50% {
            transform: translateY(50vh) translateX(10px);
          }
          100% {
            transform: translateY(105vh) translateX(-6px);
          }
        }
        @keyframes eeBulbGlow {
          0%, 100% { opacity: 0.45; transform: scale(0.95); }
          50% { opacity: 1; transform: scale(1.15); }
        }
      `}</style>
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none overflow-hidden z-40"
      >
        {SNOWFLAKES.map((flake) => (
          <span
            key={flake.id}
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animation: `eeSnowFall ${flake.duration} linear ${flake.delay} infinite`,
            }}
            className="absolute -top-3 rounded-full bg-white shadow-[0_0_4px_rgba(148,184,224,0.85)]"
          />
        ))}
      </div>
    </>
  );
}

function WinterLoader() {
  const joke = useMemo(
    () => LOADING_JOKES[Math.floor(Math.random() * LOADING_JOKES.length)],
    []
  );

  return (
    <div className="min-h-screen bg-[#EEF3F8] flex flex-col items-center justify-center px-6 text-center relative">
      <SnowfallOverlay />

      {/* Ілюмінатор пральної машинки */}
      <div className="relative w-20 h-20 rounded-full bg-white border-4 border-[#31313D] shadow-md flex items-center justify-center mb-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-b from-[#DCE6F2] to-[#EEF3F8] border-2 border-[#EA5C0B]/40 flex items-center justify-center overflow-hidden">
          <span className="text-2xl animate-spin" style={{ animationDuration: '2.4s' }}>
            ❄️
          </span>
        </div>
        {/* Ручка люка */}
        <span className="w-1.5 h-5 rounded-full bg-[#EA5C0B] absolute right-1" />
      </div>

      <div className="text-sm font-bold text-[#31313D] tracking-tight">
        EE Wash Room
      </div>
      <p className="text-xs text-[#3D4552] mt-1.5 max-w-[240px] leading-relaxed">
        {joke}
      </p>
    </div>
  );
}

function FestiveGarland() {
  const colors = ['#EA5C0B', '#EFB548', '#3764B0', '#019F6A', '#EA5C0B', '#EFB548', '#3764B0', '#019F6A', '#EA5C0B'];
  return (
    <div
      aria-hidden="true"
      className="w-full flex items-center justify-around px-3 py-1 bg-[#282832] border-b border-white/10"
    >
      {colors.map((color, idx) => (
        <span
          key={idx}
          style={{
            backgroundColor: color,
            boxShadow: `0 0 6px ${color}`,
            animation: `eeBulbGlow ${1.8 + (idx % 3) * 0.5}s ease-in-out ${idx * 0.25}s infinite`,
          }}
          className="w-1.5 h-1.5 rounded-full"
        />
      ))}
    </div>
  );
}

function RoomNumberInput({ valueDigits, onChangeDigits }) {
  return (
    <div className="flex items-center border border-[#D6E2F0] focus-within:border-[#EA5C0B] rounded-xl overflow-hidden bg-white">
      <span className="px-3 py-2.5 bg-[#E3ECF5] text-[#31313D] font-bold text-xs select-none border-r border-[#D6E2F0]">
        4-
      </span>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]{3}"
        maxLength={3}
        required
        placeholder="204"
        value={valueDigits}
        onChange={(e) => {
          const onlyThreeDigits = e.target.value.replace(/\D/g, '').slice(0, 3);
          onChangeDigits(onlyThreeDigits);
        }}
        className="w-full px-3 py-2.5 text-xs font-bold text-[#31313D] tracking-wider focus:outline-none"
      />
    </div>
  );
}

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

  const [mainView, setMainView] = useState('queue');
  const [historyFilter, setHistoryFilter] = useState('machines');

  const [authStep, setAuthStep] = useState('phone');
  const [enteredPhone, setEnteredPhone] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [matchedEmployee, setMatchedEmployee] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roomDigits, setRoomDigits] = useState('');
  const [authError, setAuthError] = useState('');

  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestRoomDigits, setGuestRoomDigits] = useState('');

  const [activeTab, setActiveTab] = useState('washer');
  const [selectedDay, setSelectedDay] = useState('today');
  const [startTimeInput, setStartTimeInput] = useState('14:00');
  const [durationHours, setDurationHours] = useState(1.5);
  const [bookingMsg, setBookingMsg] = useState(null);
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (tg) {
      tg.ready();
      tg.expand();

      if (tg.disableVerticalSwipes) {
        tg.disableVerticalSwipes();
      }
      if (tg.requestFullscreen) {
        tg.requestFullscreen();
      }
      if (tg.setHeaderColor) {
        tg.setHeaderColor('#31313D');
      }
      if (tg.setBackgroundColor) {
        tg.setBackgroundColor('#EEF3F8');
      }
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
    await Promise.all([
      fetchEmployees(),
      fetchKeyStatus(),
      fetchKeyHistory(),
      fetchBookings(),
      new Promise((resolve) => setTimeout(resolve, 850)),
    ]);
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
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const { data } = await supabase
      .from('bookings')
      .select('*, employee:employees(*)')
      .gte('end_time', sevenDaysAgo.toISOString())
      .order('start_time', { ascending: true });
    if (data) setBookings(data);
  };

  const processPhoneNumber = (rawPhone) => {
    setAuthError('');
    const norm = normalizePhone(rawPhone);
    if (norm.length < 10) {
      setAuthError('Введи коректний номер телефону.');
      return;
    }
    setEnteredPhone(norm);
    setGuestPhone(norm);

    const found = employees.find((e) => normalizePhone(e.phone) === norm);
    if (found) {
      setMatchedEmployee(found);
      setRoomDigits(extractRoomDigits(found.room_number));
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
          setAuthError('Не вдалося отримати контакт. Введи номер вручну нижче.');
        }
      });
    } else {
      setAuthError('Відкрий додаток у Telegram або введи номер вручну нижче.');
    }
  };

  const handleFinishOnboarding = async (e) => {
    e.preventDefault();
    setAuthError('');
    const formattedRoom = formatRoomStandard(roomDigits);
    if (!formattedRoom || !matchedEmployee) {
      setAuthError('Введи 3 цифри номера кімнати після 4- (наприклад: 204).');
      return;
    }
    setBusyAction(true);

    const updates = {
      room_number: formattedRoom,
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

  const handleGuestRegister = async (e) => {
    e.preventDefault();
    setAuthError('');

    const normPhone = normalizePhone(guestPhone || enteredPhone);
    const formattedRoom = formatRoomStandard(guestRoomDigits);

    if (!guestName.trim() || normPhone.length < 10 || !formattedRoom) {
      setAuthError("Вкажи ім'я, коректний номер телефону та 3 цифри кімнати після 4-.");
      return;
    }

    setBusyAction(true);
    const { data, error } = await supabase
      .from('employees')
      .insert({
        full_name: guestName.trim(),
        phone: normPhone,
        room_number: formattedRoom,
        tg_id: tgUser?.id || null,
        username: tgUser?.username || null,
        photo_url: tgUser?.photo_url || null,
      })
      .select()
      .single();

    setBusyAction(false);
    if (error) {
      if (error.code === '23505') {
        setAuthError('Цей номер телефону вже є в базі. Повернись назад і увійди за номером.');
      } else {
        setAuthError('Помилка реєстрації: ' + error.message);
      }
      return;
    }

    localStorage.setItem('ee_employee_id', data.id);
    await fetchEmployees();
    setCurrentUser(data);
  };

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
        text: `Час перетинається з бронюванням: ${conflict.employee?.full_name} (${formatTime(conflict.start_time)}–${formatTime(conflict.end_time)})`,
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

  const completedBookingsHistory = useMemo(() => {
    return bookings
      .filter((b) => new Date(b.end_time).getTime() <= nowTick)
      .sort((a, b) => new Date(b.end_time).getTime() - new Date(a.end_time).getTime());
  }, [bookings, nowTick]);

  const weeklyTopLeader = useMemo(() => {
    if (!completedBookingsHistory.length) return null;
    const counts = new Map();
    for (const b of completedBookingsHistory) {
      if (!b.employee_id || !b.employee) continue;
      const prev = counts.get(b.employee_id) || { employee: b.employee, count: 0 };
      prev.count += 1;
      counts.set(b.employee_id, prev);
    }
    let leader = null;
    for (const entry of counts.values()) {
      if (!leader || entry.count > leader.count) {
        leader = entry;
      }
    }
    return leader;
  }, [completedBookingsHistory]);

  const currentActiveMachineBooking = useMemo(() => {
    return bookings.find(
      (b) =>
        b.resource === activeTab &&
        new Date(b.start_time).getTime() <= nowTick &&
        new Date(b.end_time).getTime() > nowTick
    );
  }, [bookings, activeTab, nowTick]);

  if (loading) {
    return <WinterLoader />;
  }

  // --- ЕКРАН ОНБОРДИНГУ ---
  if (!currentUser) {
    const unregisteredEmployees = employees.filter(
      (e) =>
        !e.room_number &&
        !e.tg_id &&
        e.full_name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <div
        style={{
          paddingTop:
            'calc(var(--tg-safe-area-inset-top, 0px) + var(--tg-content-safe-area-inset-top, 0px) + 16px)',
        }}
        className="min-h-screen bg-[#EEF3F8] px-4 pb-4 flex flex-col justify-center max-w-md mx-auto relative"
      >
        <SnowfallOverlay />

        <div className="bg-white rounded-2xl shadow-sm border border-[#D6E2F0] overflow-hidden">
          <FestiveGarland />
          <div className="p-6">
            <div className="flex items-center gap-3 mb-5">
              <img
                src="/logo.png"
                alt="Elementum Energy"
                className="w-12 h-12 rounded-xl object-cover shadow-xs"
              />
              <div>
                <h1 className="text-lg font-bold text-[#31313D] leading-tight">
                  EE Wash Room 🎄
                </h1>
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
                  <div className="flex-grow border-t border-[#D6E2F0]"></div>
                  <span className="flex-shrink mx-3 text-[11px] text-[#9299A2]">або введи вручну</span>
                  <div className="flex-grow border-t border-[#D6E2F0]"></div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="tel"
                    placeholder="+380671234567"
                    value={manualPhone}
                    onChange={(e) => setManualPhone(e.target.value)}
                    className="flex-1 px-3 py-2.5 border border-[#D6E2F0] rounded-xl text-xs text-[#31313D] focus:outline-none focus:border-[#EA5C0B]"
                  />
                  <button
                    onClick={() => processPhoneNumber(manualPhone)}
                    className="px-4 py-2.5 bg-[#31313D] hover:bg-[#EA5C0B] text-white text-xs font-bold rounded-xl transition"
                  >
                    Далі
                  </button>
                </div>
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
                  Номер {enteredPhone ? `+${enteredPhone}` : ''} не знайдено в базі. Обери свій варіант:
                </p>

                <button
                  onClick={() => {
                    setAuthError('');
                    setAuthStep('select_employee');
                  }}
                  className="w-full p-4 rounded-xl border-2 border-[#D6E2F0] hover:border-[#EA5C0B] bg-[#EEF3F8]/60 hover:bg-[#EFB548]/15 text-left transition flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#31313D] text-white flex items-center justify-center shrink-0">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#31313D]">Я працівник EE</div>
                    <div className="text-[11px] text-[#3D4552] mt-0.5">
                      Обрати своє ПІБ зі списку співробітників
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setAuthError('');
                    setGuestPhone(enteredPhone || manualPhone);
                    setAuthStep('guest_register');
                  }}
                  className="w-full p-4 rounded-xl border-2 border-[#D6E2F0] hover:border-[#EA5C0B] bg-[#EEF3F8]/60 hover:bg-[#EFB548]/15 text-left transition flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#EA5C0B] text-white flex items-center justify-center shrink-0">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#31313D]">Я не працюю в EE</div>
                    <div className="text-[11px] text-[#3D4552] mt-0.5">
                      Швидка реєстрація (ім'я та номер кімнати)
                    </div>
                  </div>
                </button>
              </div>
            )}

            {authStep === 'select_employee' && (
              <div className="space-y-3">
                <button
                  onClick={() => {
                    setAuthError('');
                    setAuthStep('choose_role');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[#3D4552] hover:text-[#EA5C0B]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Назад
                </button>
                <p className="text-xs font-bold text-[#31313D]">
                  Обери себе зі списку:
                </p>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#9299A2] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Пошук за прізвищем або ім'ям..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-[#D6E2F0] rounded-xl text-xs focus:outline-none focus:border-[#EA5C0B]"
                  />
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-[#E3ECF5] border border-[#D6E2F0] rounded-xl">
                  {unregisteredEmployees.length === 0 ? (
                    <div className="p-4 text-center text-xs text-[#9299A2]">
                      Незареєстрованих співробітників за цим запитом не знайдено
                    </div>
                  ) : (
                    unregisteredEmployees.map((emp) => (
                      <button
                        key={emp.id}
                        onClick={() => {
                          setMatchedEmployee(emp);
                          setRoomDigits('');
                          setAuthStep('room');
                        }}
                        className="w-full text-left px-3 py-2.5 hover:bg-[#EFB548]/25 text-xs text-[#31313D] flex items-center justify-between gap-2"
                      >
                        <span>{emp.full_name}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {authStep === 'guest_register' && (
              <form onSubmit={handleGuestRegister} className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAuthStep('choose_role');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[#3D4552] hover:text-[#EA5C0B]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Назад
                </button>

                <p className="text-xs font-bold text-[#31313D]">Реєстрація</p>

                <div>
                  <label className="block text-[11px] font-bold text-[#31313D] mb-1">
                    Ім'я та прізвище
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Наприклад: Іванка Савюк"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full px-3 py-2 border border-[#D6E2F0] rounded-xl text-xs focus:outline-none focus:border-[#EA5C0B]"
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
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="w-full px-3 py-2.5 border border-[#D6E2F0] rounded-xl text-xs bg-[#EEF3F8] focus:bg-white focus:outline-none focus:border-[#EA5C0B]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#31313D] mb-1">
                      Номер кімнати (3 цифри)
                    </label>
                    <RoomNumberInput
                      valueDigits={guestRoomDigits}
                      onChangeDigits={setGuestRoomDigits}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busyAction}
                  className="w-full py-3 bg-[#EA5C0B] hover:bg-[#31313D] text-white text-xs font-bold rounded-xl transition mt-2"
                >
                  {busyAction ? 'Збереження...' : 'Продовжити'}
                </button>
              </form>
            )}

            {authStep === 'room' && matchedEmployee && (
              <form onSubmit={handleFinishOnboarding} className="space-y-4">
                <div className="p-3 bg-[#EFB548]/25 border border-[#EA5C0B]/40 rounded-xl flex items-center gap-3">
                  <UserCheck className="w-5 h-5 text-[#EA5C0B] shrink-0" />
                  <div>
                    <div className="text-[11px] text-[#EA5C0B] font-bold">Знайдено у списку</div>
                    <div className="font-bold text-[#31313D] text-xs">{matchedEmployee.full_name}</div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#31313D] mb-1">
                    Вкажи номер твоєї кімнати (3 цифри після 4-):
                  </label>
                  <RoomNumberInput
                    valueDigits={roomDigits}
                    onChangeDigits={setRoomDigits}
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

            <div className="mt-6 pt-4 border-t border-[#E3ECF5] flex items-center justify-center">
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
      </div>
    );
  }

  // --- ГОЛОВНИЙ ЕКРАН ---
  const isKeyMine = keyStatus?.is_taken && keyStatus?.holder_id === currentUser.id;
  const holder = keyStatus?.holder;

  return (
    <div className="min-h-screen bg-[#EEF3F8] pb-8 max-w-md mx-auto text-[#31313D] flex flex-col relative">
      <SnowfallOverlay />

      {/* Шапка профілю + зимова гірлянда + назва санаторію */}
      <header className="bg-[#31313D] text-white sticky top-0 z-10 shadow-sm">
        <div
          style={{
            paddingTop:
              'calc(var(--tg-safe-area-inset-top, 0px) + var(--tg-content-safe-area-inset-top, 0px) + 12px)',
          }}
          className="px-4 pb-3 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {currentUser.photo_url ? (
              <img
                src={currentUser.photo_url}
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
                Кімната №{currentUser.room_number}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0 pl-2 border-l border-[#9299A2]/30">
            <div className="text-[10px] font-bold tracking-wide text-[#EFB548] uppercase leading-tight flex items-center justify-end gap-1">
              <span>ARDEN PALACE</span>
              <span>🎄</span>
            </div>
            <div className="text-[9px] text-[#C2CCDB] leading-tight">
              Medical Resort &amp; SPA
            </div>
          </div>
        </div>
        <FestiveGarland />
      </header>

      <main className="p-4 space-y-4 flex-1">
        {/* БЛОК 1: СТАТУС КЛЮЧА (У ДВЕРЯХ / НА РУКАХ) */}
        <section className="bg-white rounded-2xl border border-[#D6E2F0] p-4 shadow-xs">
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
              {keyStatus?.is_taken ? 'На руках' : 'У дверях'}
            </span>
          </div>

          {!keyStatus?.is_taken ? (
            <div className="space-y-3">
              <p className="text-xs text-[#3D4552]">
                Ключ зараз має бути в дверях побутової кімнати. Якщо забираєш його з собою — відміть у додатку.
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
                    'Хто зараз з ключем від побутової кімнати? У дверях його немає 🙏'
                  )}`}
                  className="text-[11px] text-[#3764B0] hover:underline"
                >
                  Ключа немає в дверях? Написати в групу
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3 bg-[#EEF3F8]/75 border border-[#D6E2F0] rounded-xl flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  {holder?.photo_url ? (
                    <img
                      src={holder.photo_url}
                      alt=""
                      className="w-10 h-10 rounded-full object-cover border border-[#EA5C0B]/40 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#EA5C0B]/20 text-[#EA5C0B] font-bold flex items-center justify-center text-xs shrink-0">
                      {holder?.full_name?.slice(0, 2)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-[#31313D] truncate">
                      {holder?.full_name}
                    </div>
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
                  Залишив(ла) ключ у дверях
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
        <div className="grid grid-cols-2 gap-1.5 bg-[#DCE6F2] p-1 rounded-xl">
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
          <section className="bg-white rounded-2xl border border-[#D6E2F0] p-4 shadow-xs space-y-4">
            <div className="grid grid-cols-2 gap-1.5 bg-[#DCE6F2] p-1 rounded-xl">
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
                    {currentActiveMachineBooking.employee?.full_name} (кімн.{' '}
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
                <div className="flex gap-1 bg-[#DCE6F2] p-0.5 rounded-lg text-[11px]">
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
                    className="w-full px-3 py-2 border border-[#D6E2F0] rounded-xl text-xs bg-white text-[#31313D] focus:outline-none focus:border-[#EA5C0B]"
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
                            : 'bg-white text-[#31313D] border-[#D6E2F0]'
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
            <div className="pt-2 border-t border-[#E3ECF5]">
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
                    const personAvatar = b.employee?.photo_url;

                    return (
                      <div
                        key={b.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                          isMine
                            ? 'bg-[#EFB548]/25 border-[#EA5C0B]/50'
                            : 'bg-[#EEF3F8]/70 border-[#D6E2F0]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {personAvatar ? (
                            <img
                              src={personAvatar}
                              alt=""
                              className="w-9 h-9 rounded-full object-cover border border-[#D6E2F0] shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-[#31313D]/10 text-[#31313D] font-bold flex items-center justify-center text-[11px] shrink-0">
                              {b.employee?.full_name?.slice(0, 2)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="inline-block px-1.5 py-0.5 mb-1 bg-white border border-[#D6E2F0] rounded-md text-[10px] font-bold text-[#31313D]">
                              {formatTime(b.start_time)}–{formatTime(b.end_time)}
                            </div>
                            <div className="text-xs font-bold text-[#31313D] truncate">
                              {b.employee?.full_name}
                            </div>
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
          /* БЛОК 2Б: ІСТОРІЯ (ТЕХНІКА + КОМПАКТНИЙ ЛІДЕР ТИЖНЯ + КЛЮЧ) */
          <section className="bg-white rounded-2xl border border-[#D6E2F0] p-4 shadow-xs space-y-4">
            <div className="grid grid-cols-2 gap-1.5 bg-[#DCE6F2] p-1 rounded-xl">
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
                {/* Компактна міні-статистика лідера за 7 днів */}
                {weeklyTopLeader && (
                  <div className="px-3 py-2 rounded-xl bg-gradient-to-r from-[#EFB548]/20 via-[#EEF3F8] to-[#D6E2F0]/40 border border-[#EFB548]/50 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Trophy className="w-3.5 h-3.5 text-[#EA5C0B] shrink-0" />
                      <span className="text-[11px] text-[#3D4552] truncate">
                        Лідер тижня:{' '}
                        <strong className="text-[#31313D]">
                          {weeklyTopLeader.employee.full_name}
                        </strong>
                      </span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#31313D] border border-[#D6E2F0] shrink-0">
                      {weeklyTopLeader.count}{' '}
                      {weeklyTopLeader.count === 1
                        ? 'запис'
                        : weeklyTopLeader.count < 5
                        ? 'записи'
                        : 'записів'}
                    </span>
                  </div>
                )}

                {completedBookingsHistory.length === 0 ? (
                  <p className="text-xs text-[#9299A2] text-center py-6">
                    Історія прання та сушки поки що порожня
                  </p>
                ) : (
                  completedBookingsHistory.map((b) => {
                    const isWasher = b.resource === 'washer';
                    const personAvatar = b.employee?.photo_url;

                    return (
                      <div
                        key={b.id}
                        className={`p-3 rounded-xl border border-[#E3ECF5] border-l-4 flex items-center justify-between gap-2 ${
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

                            <div className="text-xs font-bold text-[#31313D] truncate">
                              {b.employee?.full_name}
                            </div>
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
                    const empAvatar = item.employee?.photo_url;

                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-[#EEF3F8]/70 border border-[#E3ECF5] flex items-center justify-between gap-2"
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
                                  Залишив(ла) у дверях
                                </span>
                              )}
                              {item.action === 'intercepted' && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#EFB548]/40 text-[#31313D] inline-flex items-center gap-1">
                                  <ArrowRightLeft className="w-2.5 h-2.5" /> Перехопив(ла) ключ
                                </span>
                              )}
                            </div>

                            <div className="text-xs font-bold text-[#31313D] truncate">
                              {item.employee?.full_name}
                            </div>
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
    </div>
  );
}