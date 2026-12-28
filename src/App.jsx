import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Key, WashingMachine, Wind, Phone, Search, CheckCircle2,
  MessageCircle, AlertCircle, Calendar, Plus, Trash2, UserCheck,
  LifeBuoy, Briefcase, UserPlus, ArrowLeft, History, ArrowRightLeft,
  Trophy, Clock, Settings, X, MapPin, Bell, BellOff, LogOut,
  Image as ImageIcon, Pencil, List, LayoutGrid, Star, Send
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
  return String(room).replace(/\D/g, '').slice(0, 4);
};

const formatRoomStandard = (digits) => {
  const clean = String(digits || '').replace(/\D/g, '').slice(0, 4);
  return clean.length === 4 ? `${clean[0]}-${clean.slice(1)}` : '';
};

const formatRoomDisplay = (digits) => {
  const clean = String(digits || '').replace(/\D/g, '').slice(0, 4);
  if (clean.length <= 1) return clean;
  return `${clean[0]}-${clean.slice(1)}`;
};

const formatTime = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
};

const formatTimeInputVal = (iso) => {
  if (!iso) return '09:00';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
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

const getNextQuarterHourTime = (baseDate = new Date()) => {
  const d = new Date(baseDate.getTime());
  const currentMinutes = d.getMinutes();
  const nextQuarter = (Math.floor(currentMinutes / 15) + 1) * 15;
  d.setMinutes(nextQuarter, 0, 0);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

const DURATION_OPTIONS = Array.from({ length: 12 }, (_, idx) => {
  const minutes = (idx + 1) * 15;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  let label = '';
  if (h === 0) label = `${m} хв`;
  else if (m === 0) label = `${h} год`;
  else label = `${h} год ${m} хв`;
  return { minutes, label };
});

// 8 рандомних побажань / жартів після бронювання
const FUN_BOOKING_MESSAGES = [
  'Нехай жодна шкарпетка сьогодні не зникне в пральному всесвіті! 🧦',
  'Бажаємо, щоб білі речі залишились білими, а нерви — сталевими! ✨',
  'Секретний лайфхак: кидай у пралку тільки одяг, без телефону і готівки 😄',
  'Хай речі висохнуть швидше, ніж закінчиться кава! ☕',
  'Збережи спокій і перевір кишені перед запуском — там може бути скарб! 💸',
  'Сьогодні чудовий день для свіжих думок і свіжого худі! 🫧',
  'Машинка вже готує своє фірмове техно на 1200 обертів! 🎵',
  'Пам’ятай: найкращий антистрес — це теплий светр прямо з сушки! 🔥',
];

const KEY_PHOTOS = [
  {
    src: '/key-corridor.png',
    caption: '1. По коридору праворуч — біла батарея',
  },
  {
    src: '/key-closeup.jpeg',
    caption: '2. Ключ захований за батареєю',
  },
];

const MACHINES = [
  {
    id: 'dryer',
    type: 'dryer',
    shortTitle: 'Сушка',
    positionLabel: 'Зліва',
    buttonTitle: 'сушку (зліва)',
    accentHex: '#3764B0',
    badgeBg: 'bg-[#3764B0]',
    selectedRing: 'border-[#3764B0] ring-2 ring-[#3764B0]/25 bg-[#EFF5FC]',
    rowTint: 'bg-[#3764B0]/5 border-l-[#3764B0]',
    rowMineTint: 'bg-[#3764B0]/15 border-[#3764B0]/40 border-l-[#3764B0]',
    Icon: Wind,
  },
  {
    id: 'washer',
    type: 'washer',
    shortTitle: 'Пралка №1',
    positionLabel: 'Центр',
    buttonTitle: 'Пралку №1 (центр)',
    accentHex: '#EA5C0B',
    badgeBg: 'bg-[#EA5C0B]',
    selectedRing: 'border-[#EA5C0B] ring-2 ring-[#EA5C0B]/25 bg-[#FFF6F0]',
    rowTint: 'bg-[#EA5C0B]/5 border-l-[#EA5C0B]',
    rowMineTint: 'bg-[#EFB548]/25 border-[#EA5C0B]/40 border-l-[#EA5C0B]',
    Icon: WashingMachine,
  },
  {
    id: 'washer_2',
    type: 'washer',
    shortTitle: 'Пралка №2',
    positionLabel: 'Справа',
    buttonTitle: 'Пралку №2 (справа)',
    accentHex: '#0D9488',
    badgeBg: 'bg-[#0D9488]',
    selectedRing: 'border-[#0D9488] ring-2 ring-[#0D9488]/25 bg-[#F0FDFA]',
    rowTint: 'bg-[#0D9488]/5 border-l-[#0D9488]',
    rowMineTint: 'bg-[#0D9488]/15 border-[#0D9488]/40 border-l-[#0D9488]',
    Icon: WashingMachine,
  },
];

const getMachineMeta = (resourceId) =>
  MACHINES.find((m) => m.id === resourceId) || MACHINES[1];

const SNOWFLAKES = Array.from({ length: 26 }, (_, i) => ({
  id: i,
  left: `${(i * 3.9 + 2) % 98}%`,
  size: i % 4 === 0 ? 6 : i % 2 === 0 ? 4.5 : 3,
  duration: `${8.5 + (i % 6) * 2.1}s`,
  delay: `-${(i * 1.1) % 9}s`,
  opacity: i % 3 === 0 ? 0.85 : 0.55,
}));

const LOADING_JOKES = [
  'Підкидаємо дров у сушку... 🔥',
  'Перевіряємо, чи не зникла друга шкарпетка... 🧦',
  'Шукаємо ключ за батареєю... 🔑',
  'Запускаємо хуртовину в барабані... ❄️',
  'Сортуємо червоні шкарпетки від білих светрів... 🎄',
];

function SnowfallOverlay() {
  return (
    <>
      <style>{`
        @keyframes eeSnowFall {
          0% { transform: translateY(-14px) translateX(0px); }
          50% { transform: translateY(50vh) translateX(12px); }
          100% { transform: translateY(105vh) translateX(-8px); }
        }
        @keyframes eeStarTwinkle {
          0%, 100% { opacity: 0.35; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        @keyframes eeDrumSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes eeWaterWave {
          0%, 100% { transform: translateY(0px) rotate(-3deg); }
          50% { transform: translateY(-2px) rotate(3deg); }
        }
        @keyframes eeToastIn {
          0% { opacity: 0; transform: translateY(-16px) scale(0.96); }
          100% { opacity: 1; transform: translateY(0px) scale(1); }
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
            className="absolute -top-3 rounded-full bg-white shadow-[0_0_5px_rgba(125,172,226,0.95)]"
          />
        ))}
      </div>
    </>
  );
}

/* Візуальний таймлайн (горизонтальна шкала 00–24) */
function TimelineSchedule({ bookings, selectedDay, nowTick, currentUserId, onEditBooking }) {
  const scrollRef = useRef(null);
  const HOUR_WIDTH = 88;
  const TOTAL_WIDTH = HOUR_WIDTH * 24;
  const hours = Array.from({ length: 25 }, (_, i) => i);

  const targetDate = useMemo(() => {
    const d = new Date(nowTick);
    if (selectedDay === 'tomorrow') d.setDate(d.getDate() + 1);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [selectedDay, nowTick]);

  const dayStartMs = targetDate.getTime();
  const dayEndMs = dayStartMs + 24 * 60 * 60 * 1000;

  useEffect(() => {
    if (!scrollRef.current) return;
    if (selectedDay === 'today') {
      const now = new Date(nowTick);
      const currentHour = now.getHours() + now.getMinutes() / 60;
      const targetScroll = Math.max(0, (currentHour - 1.5) * HOUR_WIDTH);
      scrollRef.current.scrollLeft = targetScroll;
    } else {
      scrollRef.current.scrollLeft = 8 * HOUR_WIDTH;
    }
  }, [selectedDay]);

  const nowDate = new Date(nowTick);
  const isToday = targetDate.toDateString() === nowDate.toDateString();
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const nowLeftPx = (nowMinutes / 60) * HOUR_WIDTH;

  const getShortName = (fullName) => {
    if (!fullName) return 'Користувач';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[1][0]}.`;
  };

  return (
    <div className="border border-[#D2E2F3] rounded-xl overflow-hidden bg-white">
      <div className="flex">
        <div className="w-[98px] shrink-0 bg-[#F4F8FC] border-r border-[#D2E2F3] z-10">
          <div className="h-7 border-b border-[#D2E2F3] flex items-center justify-center text-[9.5px] font-bold text-[#9299A2] uppercase tracking-wider">
            Техніка
          </div>
          {MACHINES.map((machine) => {
            const MachineIcon = machine.Icon;
            return (
              <div
                key={machine.id}
                className="h-14 border-b last:border-b-0 border-[#E3ECF5] px-2 flex flex-col justify-center gap-0.5"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: machine.accentHex }}
                  />
                  <span className="text-[10.5px] font-bold text-[#31313D] leading-tight whitespace-nowrap">
                    {machine.shortTitle}
                  </span>
                </div>
                <span className="text-[9px] text-[#9299A2] flex items-center gap-1 pl-3.5">
                  <MachineIcon className="w-2.5 h-2.5" />
                  {machine.positionLabel}
                </span>
              </div>
            );
          })}
        </div>

        <div ref={scrollRef} className="overflow-x-auto flex-1 relative">
          <div style={{ width: `${TOTAL_WIDTH}px` }} className="relative">
            <div className="h-7 border-b border-[#D2E2F3] bg-[#F8FAFC] relative">
              {hours.map((h) => (
                <div
                  key={h}
                  style={{ left: `${h * HOUR_WIDTH}px` }}
                  className="absolute top-0 bottom-0 flex flex-col justify-center -translate-x-1/2"
                >
                  <span className="text-[9.5px] font-bold text-[#64748B] px-1">
                    {h === 24 ? '24' : String(h).padStart(2, '0')}
                  </span>
                </div>
              ))}
            </div>

            <div className="relative">
              {hours.map((h) => (
                <div
                  key={`line-${h}`}
                  style={{ left: `${h * HOUR_WIDTH}px` }}
                  className="absolute top-0 bottom-0 w-px bg-[#E3ECF5] pointer-events-none"
                />
              ))}

              {isToday && (
                <div
                  style={{ left: `${nowLeftPx}px` }}
                  className="absolute top-0 bottom-0 w-[2px] bg-[#EF4444] z-20 pointer-events-none"
                >
                  <span className="w-2 h-2 rounded-full bg-[#EF4444] absolute -top-1 -left-[3px]" />
                </div>
              )}

              {MACHINES.map((machine) => {
                const machineBookings = bookings.filter((b) => {
                  if (b.resource !== machine.id) return false;
                  const s = new Date(b.start_time).getTime();
                  const e = new Date(b.end_time).getTime();
                  return e > dayStartMs && s < dayEndMs;
                });

                return (
                  <div
                    key={`track-${machine.id}`}
                    className="h-14 border-b last:border-b-0 border-[#E3ECF5] relative"
                  >
                    {machineBookings.map((b) => {
                      const sMs = Math.max(dayStartMs, new Date(b.start_time).getTime());
                      const eMs = Math.min(dayEndMs, new Date(b.end_time).getTime());
                      const startHours = (sMs - dayStartMs) / 3600000;
                      const durHours = (eMs - sMs) / 3600000;
                      const leftPx = startHours * HOUR_WIDTH;
                      const widthPx = Math.max(24, durHours * HOUR_WIDTH - 2);
                      const isMine = b.employee_id === currentUserId;
                      const isPast = new Date(b.end_time).getTime() <= nowTick;
                      const isCompact = widthPx < 54;

                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            if (isMine && !isPast) onEditBooking(b);
                          }}
                          title={`${b.employee?.full_name} (${formatTime(b.start_time)}–${formatTime(b.end_time)})`}
                          style={{
                            left: `${leftPx + 1}px`,
                            width: `${widthPx}px`,
                            backgroundColor: machine.accentHex,
                          }}
                          className={`absolute top-2 bottom-2 rounded-lg text-white flex flex-col justify-center overflow-hidden shadow-xs transition ${
                            isCompact ? 'items-center px-0.5 text-center' : 'px-1.5 text-left'
                          } ${
                            isPast
                              ? 'opacity-45'
                              : isMine
                              ? 'ring-2 ring-[#EF4444] ring-offset-1 ring-offset-white cursor-pointer hover:brightness-110'
                              : 'opacity-90 cursor-default'
                          }`}
                        >
                          {isCompact ? (
                            isMine && !isPast ? (
                              <Pencil className="w-3.5 h-3.5" />
                            ) : (
                              <span className="text-[8.5px] font-bold leading-none">
                                {formatTime(b.start_time)}
                              </span>
                            )
                          ) : (
                            <>
                              <div className="text-[9.5px] font-bold leading-tight truncate flex items-center gap-0.5">
                                {isMine && !isPast && <Pencil className="w-2.5 h-2.5 shrink-0" />}
                                <span className="truncate">
                                  {isMine ? 'Ти' : getShortName(b.employee?.full_name)}
                                </span>
                              </div>
                              <div className="text-[8.5px] opacity-90 leading-tight truncate">
                                {formatTime(b.start_time)}–{formatTime(b.end_time)}
                              </div>
                            </>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Реалістичний корпус пральної машинки / сушки у стилі Bosch Serie 4 */
function RealisticApplianceCard({ machine, isSelected, activeSlot, onSelect }) {
  const isBusy = Boolean(activeSlot);
  const isDryer = machine.type === 'dryer';

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`rounded-2xl border-2 transition-all flex flex-col justify-between overflow-hidden text-left relative pt-1.5 pb-1.5 px-1.5 ${
        isSelected
          ? `${machine.selectedRing} shadow-md scale-[1.01]`
          : 'bg-white border-[#D2E2F3] hover:border-[#9299A2]'
      }`}
    >
      <div className="w-full pb-1.5 mb-1 border-b border-[#CBD5E1] grid grid-cols-3 items-center gap-1">
        <div className="h-3.5 rounded-[3px] bg-[#F8FAFC] border border-[#CBD5E1] flex flex-col justify-center overflow-hidden">
          <div className="w-full h-1 bg-gradient-to-r from-[#CBD5E1] via-[#94A3B8] to-[#CBD5E1]" />
          {!isDryer && <div className="w-3 h-0.5 bg-[#94A3B8] mx-auto mt-0.5 rounded-full" />}
        </div>

        <div className="mx-auto w-4 h-4 rounded-full bg-gradient-to-b from-[#E2E8F0] to-[#94A3B8] p-[2px] flex items-center justify-center shadow-2xs">
          <div className="w-full h-full rounded-full bg-[#1E293B] relative flex items-start justify-center">
            <span
              style={{
                transform: isBusy ? 'rotate(35deg)' : 'rotate(0deg)',
              }}
              className="w-[1.5px] h-1.5 bg-[#EF4444] rounded-full origin-bottom transition-transform"
            />
          </div>
        </div>

        <div className="h-3.5 rounded-[3px] bg-[#0F172A] border border-[#334155] flex items-center justify-center px-0.5 shadow-inner">
          <span
            className={`font-mono text-[7px] font-bold tracking-tighter leading-none ${
              isBusy ? 'text-[#FB923C]' : 'text-[#475569]'
            }`}
          >
            {isBusy ? formatTime(activeSlot.end_time) : '--:--'}
          </span>
        </div>
      </div>

      <div className="w-full text-center mb-1">
        <span
          style={
            isSelected
              ? { backgroundColor: machine.accentHex, color: '#FFFFFF' }
              : undefined
          }
          className={`inline-block text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded ${
            isSelected ? '' : 'bg-[#F1F5F9] text-[#3D4552] border border-[#CBD5E1]'
          }`}
        >
          {machine.positionLabel}
        </span>
        <div className="text-[11px] font-bold text-[#1E293B] leading-tight mt-0.5">
          {machine.shortTitle}
        </div>
      </div>

      <div className="mx-auto my-0.5 relative">
        <div
          style={{
            borderColor: isSelected ? machine.accentHex : '#94A3B8',
          }}
          className="w-15 h-15 rounded-full bg-gradient-to-b from-[#F1F5F9] via-[#CBD5E1] to-[#94A3B8] border-2 p-[3px] shadow-sm flex items-center justify-center relative"
        >
          <div className="w-full h-full rounded-full bg-gradient-to-br from-[#334155] via-[#0F172A] to-[#020617] p-[4px] flex items-center justify-center relative">
            <span className="w-1 h-4 rounded-full bg-[#475569]/80 absolute right-0.5" />

            <div
              className={`w-full h-full rounded-full overflow-hidden relative flex items-center justify-center border border-white/15 ${
                isBusy
                  ? isDryer
                    ? 'bg-gradient-to-b from-[#FEF3C7] to-[#F59E0B]/40'
                    : 'bg-gradient-to-b from-[#DBEAFE] to-[#60A5FA]/50'
                  : 'bg-gradient-to-br from-[#CBD5E1] via-[#94A3B8] to-[#64748B]'
              }`}
            >
              {isBusy ? (
                <div
                  style={{ animation: 'eeDrumSpin 2.5s linear infinite' }}
                  className="w-full h-full relative flex items-center justify-center"
                >
                  {isDryer ? (
                    <>
                      <span className="w-3.5 h-2 rounded-xs bg-[#EA5C0B] absolute top-1.5 left-1.5 rotate-12" />
                      <span className="w-3 h-2 rounded-xs bg-[#3764B0] absolute bottom-1.5 right-1.5 -rotate-12" />
                      <span className="w-2 h-1.5 rounded-full bg-white/90 absolute top-2 right-1.5" />
                    </>
                  ) : (
                    <>
                      <div
                        style={{ animation: 'eeWaterWave 1.4s ease-in-out infinite' }}
                        className="absolute inset-x-0 bottom-0 h-4.5 bg-[#2563EB]/45 rounded-b-full"
                      />
                      <span className="w-3 h-2 rounded-xs bg-[#EA5C0B] absolute top-1.5 left-1.5 rotate-45" />
                      <span className="w-2.5 h-2 rounded-xs bg-[#0D9488] absolute bottom-1.5 right-1.5 -rotate-12" />
                      <span className="w-1.5 h-1.5 rounded-full bg-white absolute top-1 right-2" />
                      <span className="w-2 h-2 rounded-full bg-white/90 absolute bottom-2 left-1.5" />
                    </>
                  )}
                </div>
              ) : (
                <div className="w-6 h-6 rounded-full border border-dashed border-white/45 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#475569]/40 border border-white/30" />
                </div>
              )}

              <div className="absolute -top-1 -left-1 w-6 h-3 rounded-full bg-white/45 -rotate-35 pointer-events-none" />
            </div>
          </div>
        </div>

        <span className="w-2.5 h-2.5 rounded-full border border-[#CBD5E1] bg-[#F8FAFC] absolute -bottom-1 -right-2.5" />
      </div>

      <div className="mt-1.5 pt-1 border-t border-[#E2E8F0] w-full min-h-[26px] flex flex-col items-center justify-center text-center">
        {isBusy ? (
          <>
            <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#D00000] leading-none">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D00000] shrink-0" />
              Зайнято
            </span>
            <span className="text-[9px] font-bold text-[#3D4552] leading-tight mt-0.5">
              до {formatTime(activeSlot.end_time)}
            </span>
          </>
        ) : (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#019F6A] leading-tight">
            <span className="w-1.5 h-1.5 rounded-full bg-[#019F6A] shrink-0" />
            Вільно
          </span>
        )}
      </div>
    </button>
  );
}

function WinterLoader() {
  const joke = useMemo(
    () => LOADING_JOKES[Math.floor(Math.random() * LOADING_JOKES.length)],
    []
  );

  return (
    <div className="min-h-screen bg-[#E8F1FA] flex flex-col items-center justify-center px-6 text-center relative">
      <SnowfallOverlay />

      <div className="relative w-20 h-20 rounded-full bg-white border-4 border-[#1B3358] shadow-md flex items-center justify-center mb-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-b from-[#D5E6F7] to-[#EEF5FC] border-2 border-[#EA5C0B]/40 flex items-center justify-center overflow-hidden">
          <span className="text-2xl animate-spin" style={{ animationDuration: '2.4s' }}>
            ❄️
          </span>
        </div>
        <span className="w-1.5 h-5 rounded-full bg-[#EA5C0B] absolute right-1" />
      </div>

      <div className="text-sm font-bold text-[#1B3358] tracking-tight">
        EE Wash Room
      </div>
      <p className="text-xs text-[#3D4552] mt-1.5 max-w-[240px] leading-relaxed">
        {joke}
      </p>

      <div className="absolute bottom-6 left-0 right-0 text-center text-[10px] tracking-wide text-[#3D4552]/60 font-medium">
        Created by <span className="font-semibold text-[#1B3358]/75">Heorhii SAVIUK</span>
      </div>
    </div>
  );
}

function WinterSkyBackdrop({ compact = false }) {
  const stars = [
    { top: '18%', left: '16%', size: 2.5, delay: '0s' },
    { top: '26%', left: '34%', size: 2, delay: '0.7s' },
    { top: '14%', left: '48%', size: 3, delay: '1.2s' },
    { top: '28%', left: '62%', size: 2, delay: '0.4s' },
    { top: '16%', left: '78%', size: 2.5, delay: '1.6s' },
    { top: '36%', left: '24%', size: 2, delay: '1.1s' },
    { top: '34%', left: '71%', size: 2, delay: '0.9s' },
  ];

  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute inset-0 bg-gradient-to-b from-[#13243E] via-[#213F6B] to-[#3B699E]" />
      <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-64 h-36 rounded-full bg-[#8CC5FF]/20 blur-2xl" />

      {!compact &&
        stars.map((s, idx) => (
          <span
            key={idx}
            style={{
              top: s.top,
              left: s.left,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animation: `eeStarTwinkle ${2.2 + (idx % 3) * 0.6}s ease-in-out ${s.delay} infinite`,
            }}
            className="absolute rounded-full bg-white shadow-[0_0_6px_#ffffff]"
          />
        ))}

      {!compact && (
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5 absolute top-7 left-1/2 -translate-x-1/2 text-[#FFF3C4] opacity-85 drop-shadow-[0_0_8px_rgba(255,243,196,0.8)]"
          fill="currentColor"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}

      <svg
        viewBox="0 0 400 54"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-9"
      >
        <path
          d="M0,36 Q65,14 140,30 T295,24 T400,32 L400,54 L0,54 Z"
          fill="#8BB4DF"
          fillOpacity="0.45"
        />

        <g fill="#193459">
          <polygon points="34,34 27,46 41,46" />
          <polygon points="34,27 28,38 40,38" />
          <polygon points="48,37 42,47 54,47" />
          <polygon points="48,31 43,40 53,40" />

          <polygon points="338,33 331,46 345,46" />
          <polygon points="338,26 332,37 344,37" />
          <polygon points="354,36 348,47 360,47" />
          <polygon points="354,30 349,39 359,39" />
          <polygon points="368,38 363,47 373,47" />
        </g>

        <g fill="#FFFFFF" fillOpacity="0.9">
          <polygon points="34,27 30,33 38,33" />
          <polygon points="48,31 45,36 51,36" />
          <polygon points="338,26 334,32 342,32" />
          <polygon points="354,30 351,35 357,35" />
        </g>

        <path
          d="M0,42 Q95,28 195,40 T400,37 L400,54 L0,54 Z"
          fill="#E8F1FA"
        />
      </svg>
    </div>
  );
}

function RoomNumberInput({ valueDigits, onChangeDigits }) {
  return (
    <input
      type="text"
      inputMode="numeric"
      required
      maxLength={5}
      placeholder="4-516"
      value={formatRoomDisplay(valueDigits)}
      onChange={(e) => {
        const onlyDigits = e.target.value.replace(/\D/g, '').slice(0, 4);
        onChangeDigits(onlyDigits);
      }}
      className="w-full px-3 py-2.5 border border-[#D2E2F3] focus:border-[#EA5C0B] rounded-xl bg-white text-xs font-bold text-[#31313D] tracking-wider focus:outline-none"
    />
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
  const [scheduleView, setScheduleView] = useState('list');

  const [bookingToast, setBookingToast] = useState(null);
  const toastTimerRef = useRef(null);

  const [editingBooking, setEditingBooking] = useState(null);
  const [editStartTime, setEditStartTime] = useState('09:00');
  const [editDuration, setEditDuration] = useState(90);
  const [editMsg, setEditMsg] = useState(null);

  const [showKeyGuide, setShowKeyGuide] = useState(false);
  const [keyPhotoIndex, setKeyPhotoIndex] = useState(0);
  const [showRoomMap, setShowRoomMap] = useState(false);

  const [showSettings, setShowSettings] = useState(false);
  const [settingsRoomDigits, setSettingsRoomDigits] = useState('');
  const [settingsNotifications, setSettingsNotifications] = useState(true);
  const [settingsMsg, setSettingsMsg] = useState(null);

  // Стан для оцінки та відгуку
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSending, setFeedbackSending] = useState(false);
  const [feedbackDone, setFeedbackDone] = useState(false);

  // Анти-спам: ID слоту, за яким уже надіслали нагадування попередньому власнику
  const [remindedKeys, setRemindedKeys] = useState({});
  // Модалка підтвердження нагадування
  const [remindConfirm, setRemindConfirm] = useState(null);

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
  const [isManualEmployeeReg, setIsManualEmployeeReg] = useState(false);

  const [activeTab, setActiveTab] = useState('washer');
  const [selectedDay, setSelectedDay] = useState('today');
  const [startTimeInput, setStartTimeInput] = useState(() => getNextQuarterHourTime());
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [bookingMsg, setBookingMsg] = useState(null);
  const [busyAction, setBusyAction] = useState(false);

  const showSuccessToast = (title, meta, joke) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setBookingToast({ title, meta, joke });
    toastTimerRef.current = setTimeout(() => {
      setBookingToast(null);
    }, 5500);
  };

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => {
      clearInterval(timer);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (tg) {
      tg.ready();
      tg.expand();

      try {
        if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
        if (tg.requestFullscreen) tg.requestFullscreen();
        if (tg.setHeaderColor) tg.setHeaderColor('#13243E');
        if (tg.setBackgroundColor) tg.setBackgroundColor('#E8F1FA');
      } catch (e) {
        // Ігноруємо у браузері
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
    setStartTimeInput(getNextQuarterHourTime());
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

  const openEditModal = (booking) => {
    setEditingBooking(booking);
    setEditStartTime(formatTimeInputVal(booking.start_time));
    const diffMin = Math.round(
      (new Date(booking.end_time).getTime() - new Date(booking.start_time).getTime()) / 60000
    );
    const closest = DURATION_OPTIONS.reduce((prev, curr) =>
      Math.abs(curr.minutes - diffMin) < Math.abs(prev.minutes - diffMin) ? curr : prev
    );
    setEditDuration(closest.minutes);
    setEditMsg(null);
  };

  const editEndTimePreview = useMemo(() => {
    if (!editStartTime || !editStartTime.includes(':')) return '';
    const [hh, mm] = editStartTime.split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return '';
    const d = new Date();
    d.setHours(hh, mm + editDuration, 0, 0);
    return d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  }, [editStartTime, editDuration]);

  const handleSaveEditBooking = async (e) => {
    e.preventDefault();
    if (!editingBooking || busyAction) return;
    setEditMsg(null);

    const [hh, mm] = editStartTime.split(':').map(Number);
    const start = new Date(editingBooking.start_time);
    start.setHours(hh, mm, 0, 0);
    const end = new Date(start.getTime() + editDuration * 60 * 1000);

    if (end.getTime() <= Date.now()) {
      setEditMsg({ type: 'error', text: 'Цей час уже минув. Обери актуальний час.' });
      return;
    }

    const conflict = bookings.find(
      (b) =>
        b.id !== editingBooking.id &&
        b.resource === editingBooking.resource &&
        new Date(b.start_time) < end &&
        new Date(b.end_time) > start
    );

    if (conflict) {
      setEditMsg({
        type: 'error',
        text: `Час перетинається з бронюванням: ${conflict.employee?.full_name} (${formatTime(conflict.start_time)}–${formatTime(conflict.end_time)})`,
      });
      return;
    }

    setBusyAction(true);
    const { error } = await supabase
      .from('bookings')
      .update({
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        notified_start: false,
        notified_end: false,
      })
      .eq('id', editingBooking.id);
    setBusyAction(false);

    if (error) {
      setEditMsg({ type: 'error', text: 'Помилка збереження: ' + error.message });
      return;
    }

    await fetchBookings();
    const meta = getMachineMeta(editingBooking.resource);
    setEditingBooking(null);
    showSuccessToast(
      'Час оновлено!',
      `${meta.shortTitle} • ${formatTime(start.toISOString())}–${formatTime(end.toISOString())}`,
      'Зміни успішно збережено 👍'
    );
  };

  const openSettings = () => {
    if (!currentUser) return;
    setSettingsRoomDigits(extractRoomDigits(currentUser.room_number));
    setSettingsNotifications(currentUser.notifications_enabled !== false);
    setSettingsMsg(null);
    setShowSettings(true);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!currentUser || busyAction) return;
    setSettingsMsg(null);

    const formattedRoom = formatRoomStandard(settingsRoomDigits);
    if (!formattedRoom) {
      setSettingsMsg({ type: 'error', text: 'Введи номер у форматі X-XXX (наприклад: 4-516).' });
      return;
    }

    setBusyAction(true);
    const { data, error } = await supabase
      .from('employees')
      .update({
        room_number: formattedRoom,
        notifications_enabled: settingsNotifications,
        updated_at: new Date().toISOString(),
      })
      .eq('id', currentUser.id)
      .select()
      .single();
    setBusyAction(false);

    if (error) {
      setSettingsMsg({ type: 'error', text: 'Помилка: ' + error.message });
      return;
    }

    setCurrentUser(data);
    setSettingsMsg({ type: 'success', text: 'Збережено!' });
    fetchEmployees();
    setTimeout(() => {
      setShowSettings(false);
      setSettingsMsg(null);
    }, 650);
  };

  const handleLogout = () => {
    localStorage.removeItem('ee_employee_id');
    setShowSettings(false);
    setCurrentUser(null);
    setMatchedEmployee(null);
    setAuthStep('phone');
    setAuthError('');
    setEnteredPhone('');
    setManualPhone('');
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackRating || feedbackSending) return;
    setFeedbackSending(true);

    const { error } = await supabase.from('feedback').insert({
      employee_id: currentUser?.id || null,
      rating: feedbackRating,
      comment: feedbackComment.trim() || null,
    });

    setFeedbackSending(false);
    if (!error) {
      setFeedbackDone(true);
      setTimeout(() => {
        setShowFeedbackModal(false);
        setFeedbackDone(false);
        setFeedbackRating(0);
        setFeedbackComment('');
      }, 1400);
    }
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
      setAuthError('Введи номер кімнати у форматі X-XXX (наприклад: 4-516).');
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
      setAuthError("Вкажи ім'я, коректний номер телефону та кімнату у форматі X-XXX.");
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
        notifications_enabled: true,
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

    const isIntercept =
      keyStatus?.is_taken && keyStatus?.holder_id && keyStatus.holder_id !== currentUser.id;
    const prevHolderId = isIntercept ? keyStatus.holder_id : null;
    const nowIso = new Date().toISOString();

    setKeyStatus((prev) => ({
      ...(prev || { id: 1 }),
      is_taken: true,
      holder_id: currentUser.id,
      holder: currentUser,
      taken_at: nowIso,
      updated_at: nowIso,
    }));

    const [statusRes, historyRes] = await Promise.all([
      supabase
        .from('key_status')
        .upsert({
          id: 1,
          is_taken: true,
          holder_id: currentUser.id,
          taken_at: nowIso,
          updated_at: nowIso,
        }),
      supabase.from('key_history').insert({
        employee_id: currentUser.id,
        action: isIntercept ? 'intercepted' : 'taken',
        previous_holder_id: prevHolderId,
      }),
    ]);

    if (statusRes.error) console.error('key_status error:', statusRes.error);
    if (historyRes.error) console.error('key_history error:', historyRes.error);

    await Promise.all([fetchKeyStatus(), fetchKeyHistory()]);
    setBusyAction(false);
  };

  const handleReturnKey = async () => {
    if (!currentUser || busyAction) return;
    setBusyAction(true);
    const nowIso = new Date().toISOString();

    setKeyStatus((prev) => ({
      ...(prev || { id: 1 }),
      is_taken: false,
      holder_id: null,
      holder: null,
      taken_at: null,
      updated_at: nowIso,
    }));

    const [statusRes, historyRes] = await Promise.all([
      supabase
        .from('key_status')
        .upsert({
          id: 1,
          is_taken: false,
          holder_id: null,
          taken_at: null,
          updated_at: nowIso,
        }),
      supabase.from('key_history').insert({
        employee_id: currentUser.id,
        action: 'returned',
      }),
    ]);

    if (statusRes.error) console.error('key_status error:', statusRes.error);
    if (historyRes.error) console.error('key_history error:', historyRes.error);

    await Promise.all([fetchKeyStatus(), fetchKeyHistory()]);
    setBusyAction(false);
  };

  const handleDaySwitch = (day) => {
    setSelectedDay(day);
    setBookingMsg(null);
    if (day === 'today') {
      setStartTimeInput(getNextQuarterHourTime());
    } else if (startTimeInput === getNextQuarterHourTime()) {
      setStartTimeInput('09:00');
    }
  };

  const calculatedEndTimePreview = useMemo(() => {
    if (!startTimeInput || !startTimeInput.includes(':')) return '';
    const [hh, mm] = startTimeInput.split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return '';
    const d = new Date();
    d.setHours(hh, mm + durationMinutes, 0, 0);
    return d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  }, [startTimeInput, durationMinutes]);

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    setBookingMsg(null);
    if (!currentUser || busyAction) return;

    const [hh, mm] = startTimeInput.split(':').map(Number);
    const start = new Date();
    if (selectedDay === 'tomorrow') start.setDate(start.getDate() + 1);
    start.setHours(hh, mm, 0, 0);

    const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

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
      const meta = getMachineMeta(activeTab);
      const dayLabel = selectedDay === 'today' ? 'Сьогодні' : 'Завтра';
      const randomJoke =
        FUN_BOOKING_MESSAGES[Math.floor(Math.random() * FUN_BOOKING_MESSAGES.length)];

      showSuccessToast(
        'Заброньовано!',
        `${meta.shortTitle} • ${dayLabel}, ${formatTime(start.toISOString())}–${formatTime(end.toISOString())}`,
        randomJoke
      );
      fetchBookings();
    }
  };

  const handleCancelBooking = async (id) => {
    await supabase.from('bookings').delete().eq('id', id);
    fetchBookings();
  };

  // Дострокове звільнення + миттєве сповіщення наступному в черзі
  const handleFinishEarly = async (booking) => {
    if (busyAction || !booking) return;
    setBusyAction(true);

    await supabase
      .from('bookings')
      .update({
        end_time: new Date().toISOString(),
        notified_end: true,
      })
      .eq('id', booking.id);

    supabase.functions
      .invoke('notify-event', {
        body: { type: 'released_early', resource: booking.resource },
      })
      .catch(console.error);

    await fetchBookings();
    showSuccessToast(
      'Машинку звільнено!',
      null,
      'Якщо сьогодні хтось далі в черзі — бот уже попередив його ✨'
    );
    setBusyAction(false);
  };

  // Нагадування останньому власнику забрати речі
  const handleRemindPreviousOwner = async (myBooking, prevBooking) => {
    if (!myBooking || !prevBooking || busyAction) return;
    const key = `${myBooking.id}_${prevBooking.id}`;
    if (remindedKeys[key]) return;

    setBusyAction(true);
    const { error } = await supabase.functions.invoke('notify-event', {
      body: {
        type: 'remind_previous',
        resource: myBooking.resource,
        senderName: currentUser?.full_name,
        senderRoom: currentUser?.room_number,
        senderBookingStart: myBooking.start_time,
      },
    });
    setBusyAction(false);

    if (error) {
      showSuccessToast('Не вдалося надіслати', null, 'Спробуй, будь ласка, ще раз або напиши в чат.');
      return;
    }

    setRemindedKeys((prev) => ({ ...prev, [key]: true }));
    showSuccessToast(
      'Нагадування надіслано!',
      prevBooking.employee?.full_name,
      'Бот ввічливо попросив забрати речі 🙏'
    );
  };

  const activeBookingsByMachine = useMemo(() => {
    const map = {};
    for (const m of MACHINES) {
      map[m.id] = bookings.find(
        (b) =>
          b.resource === m.id &&
          new Date(b.start_time).getTime() <= nowTick &&
          new Date(b.end_time).getTime() > nowTick
      );
    }
    return map;
  }, [bookings, nowTick]);

  // Остання завершена бронь по кожній машинці (точно найближча до now)
  const lastCompletedByMachine = useMemo(() => {
    const map = {};
    for (const m of MACHINES) {
      const completed = bookings
        .filter((b) => b.resource === m.id && new Date(b.end_time).getTime() <= nowTick)
        .sort((a, b) => new Date(b.end_time).getTime() - new Date(a.end_time).getTime());
      map[m.id] = completed[0] || null;
    }
    return map;
  }, [bookings, nowTick]);

  const unifiedActiveSchedule = useMemo(() => {
    const target = new Date(nowTick);
    if (selectedDay === 'tomorrow') target.setDate(target.getDate() + 1);
    const targetDateStr = target.toDateString();

    return bookings
      .filter(
        (b) =>
          new Date(b.start_time).toDateString() === targetDateStr &&
          new Date(b.end_time).getTime() > nowTick
      )
      .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  }, [bookings, selectedDay, nowTick]);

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
        className="min-h-screen bg-[#E8F1FA] px-4 pb-4 flex flex-col justify-center max-w-md mx-auto relative"
      >
        <SnowfallOverlay />

        <div className="bg-white rounded-2xl shadow-sm border border-[#D2E2F3] overflow-hidden">
          <div className="relative px-6 pt-5 pb-9 text-white overflow-hidden">
            <WinterSkyBackdrop compact />
            <div className="relative z-10 flex items-center gap-3">
              <img
                src="/logo.png"
                alt="Elementum Energy"
                className="w-12 h-12 rounded-xl object-cover shadow-xs border border-white/20"
              />
              <div>
                <h1 className="text-lg font-bold text-white leading-tight flex items-center gap-1.5">
                  <span>EE Wash Room</span>
                  <span>❄️</span>
                </h1>
                <p className="text-xs text-[#D5E6F7] mt-0.5">
                  Побутова кімната • Elementum Energy
                </p>
              </div>
            </div>
          </div>

          <div className="px-6 pb-6 pt-2">
            {authStep === 'phone' && (
              <div className="space-y-4">
                <button
                  onClick={handleTelegramContact}
                  className="w-full py-3 px-4 bg-[#EA5C0B] hover:bg-[#1B3358] text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition"
                >
                  <Phone className="w-4 h-4" />
                  Поділитися номером телефону
                </button>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-[#D2E2F3]"></div>
                  <span className="flex-shrink mx-3 text-[11px] text-[#9299A2]">або введи вручну</span>
                  <div className="flex-grow border-t border-[#D2E2F3]"></div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="tel"
                    placeholder="+380671234567"
                    value={manualPhone}
                    onChange={(e) => setManualPhone(e.target.value)}
                    className="flex-1 px-3 py-2.5 border border-[#D2E2F3] rounded-xl text-xs text-[#31313D] focus:outline-none focus:border-[#EA5C0B]"
                  />
                  <button
                    onClick={() => processPhoneNumber(manualPhone)}
                    className="px-4 py-2.5 bg-[#1B3358] hover:bg-[#EA5C0B] text-white text-xs font-bold rounded-xl transition"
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
                  className="w-full p-4 rounded-xl border-2 border-[#D2E2F3] hover:border-[#EA5C0B] bg-[#E8F1FA]/60 hover:bg-[#EFB548]/15 text-left transition flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#1B3358] text-white flex items-center justify-center shrink-0">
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
                    setIsManualEmployeeReg(false);
                    setGuestPhone(enteredPhone || manualPhone);
                    setAuthStep('guest_register');
                  }}
                  className="w-full p-4 rounded-xl border-2 border-[#D2E2F3] hover:border-[#EA5C0B] bg-[#E8F1FA]/60 hover:bg-[#EFB548]/15 text-left transition flex items-center gap-3"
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
                    className="w-full pl-9 pr-3 py-2 border border-[#D2E2F3] rounded-xl text-xs focus:outline-none focus:border-[#EA5C0B]"
                  />
                </div>
                <div className="max-h-52 overflow-y-auto divide-y divide-[#E3ECF5] border border-[#D2E2F3] rounded-xl">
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

                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setIsManualEmployeeReg(true);
                    setGuestName(searchQuery.trim());
                    setGuestPhone(enteredPhone || manualPhone);
                    setAuthStep('guest_register');
                  }}
                  className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#EA5C0B]/60 bg-[#EA5C0B]/5 hover:bg-[#EA5C0B]/15 text-[#EA5C0B] text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Не знайшов себе у списку? Зареєструватись вручну
                </button>
              </div>
            )}

            {authStep === 'guest_register' && (
              <form onSubmit={handleGuestRegister} className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAuthStep(isManualEmployeeReg ? 'select_employee' : 'choose_role');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[#3D4552] hover:text-[#EA5C0B]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Назад
                </button>

                <p className="text-xs font-bold text-[#31313D]">
                  {isManualEmployeeReg ? 'Ручна реєстрація працівника EE' : 'Реєстрація'}
                </p>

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
                    className="w-full px-3 py-2 border border-[#D2E2F3] rounded-xl text-xs focus:outline-none focus:border-[#EA5C0B]"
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
                      className="w-full px-3 py-2.5 border border-[#D2E2F3] rounded-xl text-xs bg-[#E8F1FA] focus:bg-white focus:outline-none focus:border-[#EA5C0B]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#31313D] mb-1">
                      Кімната (X-XXX)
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
                  className="w-full py-3 bg-[#EA5C0B] hover:bg-[#1B3358] text-white text-xs font-bold rounded-xl transition mt-2"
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
                    Вкажи номер твоєї кімнати (формат X-XXX):
                  </label>
                  <RoomNumberInput
                    valueDigits={roomDigits}
                    onChangeDigits={setRoomDigits}
                  />
                </div>

                <button
                  type="submit"
                  disabled={busyAction}
                  className="w-full py-3 bg-[#EA5C0B] hover:bg-[#1B3358] text-white text-xs font-bold rounded-xl transition"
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
  const selectedMachineMeta = getMachineMeta(activeTab);
  const selectedMachineCurrentBooking = activeBookingsByMachine[activeTab];
  const isSelectedMachineMine =
    selectedMachineCurrentBooking &&
    selectedMachineCurrentBooking.employee_id === currentUser.id;
  const lastCompletedBooking = lastCompletedByMachine[activeTab];
  const canRemindPrevious =
    isSelectedMachineMine &&
    lastCompletedBooking &&
    lastCompletedBooking.employee_id !== currentUser.id;
  const remindKey =
    canRemindPrevious
      ? `${selectedMachineCurrentBooking.id}_${lastCompletedBooking.id}`
      : null;
  const alreadyReminded = remindKey ? Boolean(remindedKeys[remindKey]) : false;

  return (
    <div className="min-h-screen bg-[#E8F1FA] pb-8 max-w-md mx-auto text-[#31313D] flex flex-col relative">
      <SnowfallOverlay />

      {/* Світле нативне сповіщення (Toast) з побажанням */}
      {bookingToast && (
        <div
          style={{
            top: 'calc(var(--tg-safe-area-inset-top, 0px) + var(--tg-content-safe-area-inset-top, 0px) + 10px)',
            animation: 'eeToastIn 0.25s ease-out forwards',
          }}
          className="fixed inset-x-0 mx-auto z-50 w-[92%] max-w-sm bg-white/95 backdrop-blur-md text-[#1B3358] rounded-2xl border border-[#D2E2F3] shadow-[0_12px_32px_rgba(19,36,62,0.28)] p-3.5 flex items-start gap-3"
        >
          <div className="w-8 h-8 rounded-xl bg-[#019F6A]/15 text-[#019F6A] flex items-center justify-center shrink-0 mt-0.5">
            <CheckCircle2 className="w-4.5 h-4.5" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="text-[12.5px] font-bold leading-tight text-[#1B3358]">
              {bookingToast.title}
            </div>
            {bookingToast.meta && (
              <div className="text-[11px] font-semibold text-[#3764B0] mt-0.5">
                {bookingToast.meta}
              </div>
            )}
            <div className="text-[11px] text-[#3D4552] mt-1 leading-snug">
              {bookingToast.joke}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBookingToast(null)}
            className="p-1 -mr-1 -mt-1 rounded-lg text-[#9299A2] hover:text-[#1B3358] hover:bg-[#E8F1FA] shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Зимова шапка */}
      <header className="text-white sticky top-0 z-20 relative overflow-hidden">
        <WinterSkyBackdrop />

        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-3.5 left-1/2 -translate-x-1/2 z-10 w-full text-center"
        >
          <span className="text-[11px] font-bold uppercase tracking-[0.3em] bg-gradient-to-b from-white via-[#E0EEFF] to-[#8CC5FF]/80 bg-clip-text text-transparent drop-shadow-[0_0_10px_rgba(140,197,255,0.55)]">
            Elementum Energy
          </span>
        </div>

        <div
          style={{
            paddingTop:
              'calc(var(--tg-safe-area-inset-top, 0px) + var(--tg-content-safe-area-inset-top, 0px) + 18px)',
          }}
          className="relative z-10 px-4 pb-12 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {currentUser.photo_url ? (
              <img
                src={currentUser.photo_url}
                alt=""
                className="w-9 h-9 rounded-full object-cover border-2 border-[#EA5C0B] shadow-xs shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#EA5C0B] text-white font-bold flex items-center justify-center text-xs shadow-xs shrink-0">
                {currentUser.full_name.slice(0, 2)}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-bold text-white leading-tight truncate drop-shadow-xs">
                {currentUser.full_name}
              </div>
              <div className="text-[11px] text-[#D5E6F7] truncate">
                Кімната №{currentUser.room_number}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="text-right pl-2.5 border-l border-white/25">
              <div className="text-[10px] font-bold tracking-wide text-[#FFE082] uppercase leading-tight flex items-center justify-end gap-1 drop-shadow-xs">
                <span>ARDEN PALACE</span>
                <span>🎄</span>
              </div>
              <div className="text-[9px] text-[#D5E6F7] leading-tight">
                Medical Resort &amp; SPA
              </div>
            </div>

            <button
              type="button"
              onClick={openSettings}
              className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-white transition"
              title="Налаштування"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="px-4 -mt-2 space-y-4 flex-1 relative z-10">
        {/* БЛОК 1: СТАТУС КЛЮЧА */}
        <section className="bg-white rounded-2xl border border-[#D2E2F3] p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Key className="w-4 h-4 text-[#EA5C0B] shrink-0" />
              <h2 className="font-bold text-[13px] text-[#31313D] whitespace-nowrap">
                Ключ
              </h2>
            </div>

            <span
              className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                keyStatus?.is_taken
                  ? 'bg-[#EA5C0B]/15 text-[#EA5C0B]'
                  : 'bg-[#CBDCD7]/60 text-[#063025]'
              }`}
            >
              {!keyStatus?.is_taken
                ? 'За батареєю'
                : isKeyMine
                ? 'У тебе'
                : 'На руках'}
            </span>
          </div>

          {!keyStatus?.is_taken ? (
            <div className="space-y-2.5">
              <button
                onClick={handleTakeKey}
                disabled={busyAction}
                className="w-full py-2.5 bg-[#EA5C0B] hover:bg-[#1B3358] text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
              >
                <Key className="w-3.5 h-3.5" />
                Я взяв(ла) ключ
              </button>

              <div className="flex items-center justify-center gap-3 text-[11px] flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setKeyPhotoIndex(0);
                    setShowKeyGuide(true);
                  }}
                  className="inline-flex items-center gap-1 font-bold text-[#3764B0] hover:text-[#EA5C0B] transition"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Фото, де ключ
                </button>
                <span className="text-[#CBD5E1]">|</span>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(' ')}&text=${encodeURIComponent(
                    'Хто зараз з ключем від побутової кімнати? За батареєю його немає 🙏'
                  )}`}
                  className="text-[#64748B] hover:text-[#3764B0] hover:underline transition"
                >
                  Немає ключа? Написати в групу
                </a>
              </div>
            </div>
          ) : isKeyMine ? (
            <button
              onClick={handleReturnKey}
              disabled={busyAction}
              className="w-full py-2.5 bg-[#1B3358] hover:bg-[#EA5C0B] text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#019F6A]" />
              Повернув(ла) ключ за батарею
            </button>
          ) : (
            <div className="space-y-2">
              <div className="px-3 py-2 bg-[#E8F1FA]/75 border border-[#D2E2F3] rounded-xl flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {holder?.photo_url ? (
                    <img
                      src={holder.photo_url}
                      alt=""
                      className="w-8 h-8 rounded-full object-cover border border-[#EA5C0B]/40 shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[#EA5C0B]/20 text-[#EA5C0B] font-bold flex items-center justify-center text-[11px] shrink-0">
                      {holder?.full_name?.slice(0, 2)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-[#31313D] leading-tight truncate">
                      {holder?.full_name}
                    </div>
                    <div className="text-[10.5px] text-[#3D4552] leading-tight mt-0.5 truncate">
                      кімн. №{holder?.room_number} • {timeAgo(keyStatus.taken_at)}
                    </div>
                  </div>
                </div>

                {(holder?.username || holder?.tg_id) && (
                  <a
                    href={
                      holder.username
                        ? `https://t.me/${holder.username}`
                        : `tg://user?id=${holder.tg_id}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 bg-[#3764B0] text-white rounded-lg hover:bg-[#1B3358] transition shrink-0"
                    title="Написати в Telegram"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <button
                onClick={handleTakeKey}
                disabled={busyAction}
                className="w-full py-2 bg-[#EFB548]/35 hover:bg-[#EFB548]/60 text-[#31313D] border border-[#EA5C0B]/40 text-xs font-bold rounded-xl transition"
              >
                Ключ вже у мене (перехопити)
              </button>
            </div>
          )}
        </section>

        {/* ПЕРЕМИКАЧ: АКТУАЛЬНИЙ ГРАФІК / ІСТОРІЯ */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#D5E4F4] p-1 rounded-xl">
          <button
            onClick={() => setMainView('queue')}
            className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              mainView === 'queue'
                ? 'bg-[#1B3358] text-white shadow-xs'
                : 'text-[#3D4552] hover:text-[#1B3358]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Актуальний графік
          </button>
          <button
            onClick={() => setMainView('history')}
            className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              mainView === 'history'
                ? 'bg-[#1B3358] text-white shadow-xs'
                : 'text-[#3D4552] hover:text-[#1B3358]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Історія
          </button>
        </div>

        {mainView === 'queue' ? (
          <section className="bg-white rounded-2xl border border-[#D2E2F3] p-4 shadow-xs space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold text-[#3D4552]">
                  Обери техніку (зліва → направо):
                </span>
                <button
                  type="button"
                  onClick={() => setShowRoomMap(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3764B0] hover:text-[#EA5C0B] transition shrink-0"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Фото, де кімната
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {MACHINES.map((machine) => (
                  <RealisticApplianceCard
                    key={machine.id}
                    machine={machine}
                    isSelected={activeTab === machine.id}
                    activeSlot={activeBookingsByMachine[machine.id]}
                    onSelect={() => {
                      setActiveTab(machine.id);
                      setBookingMsg(null);
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div
                className={`p-3 rounded-xl border text-xs min-h-[62px] flex items-center justify-between gap-2 ${
                  selectedMachineCurrentBooking
                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                    : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                }`}
              >
                {selectedMachineCurrentBooking ? (
                  <>
                    <div className="min-w-0">
                      <div className="font-bold leading-snug">
                        {selectedMachineMeta.shortTitle} • до{' '}
                        {formatTime(selectedMachineCurrentBooking.end_time)}
                      </div>
                      <div className="text-[11px] text-[#7F1D1D]/80 mt-0.5 leading-snug truncate flex items-center gap-1.5">
                        {selectedMachineCurrentBooking.employee?.photo_url && (
                          <img
                            src={selectedMachineCurrentBooking.employee.photo_url}
                            alt=""
                            className="w-4 h-4 rounded-full object-cover shrink-0"
                          />
                        )}
                        <span className="truncate">
                          {isSelectedMachineMine ? 'Твій слот' : selectedMachineCurrentBooking.employee?.full_name} (кімн.{' '}
                          {selectedMachineCurrentBooking.employee?.room_number})
                        </span>
                      </div>
                    </div>

                    {isSelectedMachineMine && (
                      <button
                        type="button"
                        onClick={() => handleFinishEarly(selectedMachineCurrentBooking)}
                        disabled={busyAction}
                        className="px-2.5 py-1.5 rounded-lg bg-[#019F6A] hover:bg-[#063025] text-white text-[10px] font-bold shrink-0 inline-flex items-center gap-1 transition shadow-xs"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Звільнити
                      </button>
                    )}
                  </>
                ) : (
                  <div className="min-w-0">
                    <div className="font-bold flex items-center gap-1.5 leading-snug">
                      <CheckCircle2 className="w-4 h-4 text-[#019F6A] shrink-0" />
                      <span className="truncate">
                        {selectedMachineMeta.shortTitle} ({selectedMachineMeta.positionLabel.toLowerCase()}) зараз вільна
                      </span>
                    </div>
                    <div className="text-[11px] text-[#166534]/80 mt-0.5 leading-snug pl-5.5">
                      Можна бронювати слот прямо зараз
                    </div>
                  </div>
                )}
              </div>

              {/* Кнопка нагадування попередньому власнику (через модалку підтвердження) */}
              {canRemindPrevious && (
                <button
                  type="button"
                  disabled={busyAction || alreadyReminded}
                  onClick={() =>
                    setRemindConfirm({
                      myBooking: selectedMachineCurrentBooking,
                      prevBooking: lastCompletedBooking,
                    })
                  }
                  className={`w-full py-2 px-3 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition ${
                    alreadyReminded
                      ? 'bg-[#F1F5F9] border-[#CBD5E1] text-[#64748B] cursor-default'
                      : 'bg-[#EFF6FF] hover:bg-[#DBEAFE] border-[#BFDBFE] text-[#1D4ED8]'
                  }`}
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  {alreadyReminded
                    ? `Нагадування надіслано (${lastCompletedBooking.employee?.full_name})`
                    : `Речі ще всередині? Нагадати ${lastCompletedBooking.employee?.full_name}`}
                </button>
              )}
            </div>

            <form onSubmit={handleCreateBooking} className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#31313D] flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#EA5C0B]" />
                  Забронювати слот
                </span>
                <div className="flex gap-1 bg-[#D5E4F4] p-0.5 rounded-lg text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleDaySwitch('today')}
                    className={`px-2.5 py-1 rounded-md font-bold transition ${
                      selectedDay === 'today' ? 'bg-white text-[#1B3358] shadow-xs' : 'text-[#3D4552]'
                    }`}
                  >
                    Сьогодні
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDaySwitch('tomorrow')}
                    className={`px-2.5 py-1 rounded-md font-bold transition ${
                      selectedDay === 'tomorrow' ? 'bg-white text-[#1B3358] shadow-xs' : 'text-[#3D4552]'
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
                    className="w-full px-3 py-2 border border-[#D2E2F3] rounded-xl text-xs font-bold bg-white text-[#31313D] focus:outline-none focus:border-[#EA5C0B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#3D4552] mb-1 flex items-center justify-between">
                    <span>Тривалість</span>
                    {calculatedEndTimePreview && (
                      <span className="text-[10px] font-bold text-[#EA5C0B]">
                        до {calculatedEndTimePreview}
                      </span>
                    )}
                  </label>
                  <div className="relative">
                    <select
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(Number(e.target.value))}
                      className="w-full px-3 py-2 pr-7 border border-[#D2E2F3] rounded-xl text-xs font-bold bg-white text-[#31313D] focus:outline-none focus:border-[#EA5C0B] appearance-none"
                    >
                      {DURATION_OPTIONS.map((opt) => (
                        <option key={opt.minutes} value={opt.minutes}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <Clock className="w-3.5 h-3.5 text-[#9299A2] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={busyAction}
                className={`w-full py-2.5 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${selectedMachineMeta.badgeBg} hover:opacity-95`}
              >
                <Plus className="w-4 h-4" />
                Записатися на {selectedMachineMeta.buttonTitle}
              </button>

              {bookingMsg && bookingMsg.type === 'error' && (
                <div className="p-2.5 rounded-xl text-xs flex items-start gap-2 bg-[#D00000]/10 text-[#D00000] border border-[#D00000]/30">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{bookingMsg.text}</span>
                </div>
              )}
            </form>

            {/* РОЗКЛАД: ПЕРЕМИКАЧ СПИСОК / ТАЙМЛАЙН */}
            <div className="pt-2 border-t border-[#E3ECF5] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                 <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#9299A2] whitespace-nowrap">
                  {selectedDay === 'today' ? 'Сьогодні' : 'Завтра'} ({unifiedActiveSchedule.length})
                 </h3>
                <div className="flex gap-0.5 bg-[#E8F1FA] p-0.5 rounded-lg border border-[#D2E2F3]">
                  <button
                    type="button"
                    onClick={() => setScheduleView('list')}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 transition ${
                      scheduleView === 'list'
                        ? 'bg-[#1B3358] text-white shadow-xs'
                        : 'text-[#3D4552]'
                    }`}
                  >
                    <List className="w-3 h-3" />
                    Список
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleView('timeline')}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 transition ${
                      scheduleView === 'timeline'
                        ? 'bg-[#1B3358] text-white shadow-xs'
                        : 'text-[#3D4552]'
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" />
                    Таймлайн
                  </button>
                </div>
              </div>

              {scheduleView === 'timeline' ? (
                <TimelineSchedule
                  bookings={bookings}
                  selectedDay={selectedDay}
                  nowTick={nowTick}
                  currentUserId={currentUser.id}
                  onEditBooking={openEditModal}
                />
              ) : unifiedActiveSchedule.length === 0 ? (
                <p className="text-xs text-[#9299A2] text-center py-4">
                  Актуальних записів немає — усі машини вільні
                </p>
              ) : (
                <div className="space-y-2">
                  {unifiedActiveSchedule.map((b) => {
                    const isMine = b.employee_id === currentUser.id;
                    const meta = getMachineMeta(b.resource);
                    const MachineIcon = meta.Icon;
                    const personAvatar = b.employee?.photo_url;

                    return (
                      <div
                        key={b.id}
                        className={`p-3 rounded-xl border border-[#D2E2F3] border-l-4 flex items-center justify-between gap-2 ${
                          isMine ? meta.rowMineTint : meta.rowTint
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {personAvatar ? (
                            <img
                              src={personAvatar}
                              alt=""
                              className="w-9 h-9 rounded-full object-cover border border-[#D2E2F3] shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-[#1B3358]/10 text-[#1B3358] font-bold flex items-center justify-center text-[11px] shrink-0">
                              {b.employee?.full_name?.slice(0, 2)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap mb-1">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md text-white inline-flex items-center gap-1 ${meta.badgeBg}`}
                              >
                                <MachineIcon className="w-3 h-3" /> {meta.shortTitle}
                              </span>
                              <span className="px-1.5 py-0.5 bg-white border border-[#D2E2F3] rounded-md text-[10px] font-bold text-[#31313D]">
                                {formatTime(b.start_time)}–{formatTime(b.end_time)}
                              </span>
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
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditModal(b)}
                              className="p-2 text-[#019F6A] hover:bg-[#019F6A]/10 rounded-lg transition"
                              title="Редагувати час"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancelBooking(b.id)}
                              className="p-2 text-[#D00000] hover:bg-[#D00000]/10 rounded-lg transition"
                              title="Видалити запис"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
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
          <section className="bg-white rounded-2xl border border-[#D2E2F3] p-4 shadow-xs space-y-4">
            <div className="grid grid-cols-2 gap-1.5 bg-[#D5E4F4] p-1 rounded-xl">
              <button
                onClick={() => setHistoryFilter('machines')}
                className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  historyFilter === 'machines'
                    ? 'bg-white text-[#1B3358] shadow-xs'
                    : 'text-[#3D4552]'
                }`}
              >
                <WashingMachine className="w-3.5 h-3.5 text-[#EA5C0B]" />
                Пралки та Сушка
              </button>
              <button
                onClick={() => setHistoryFilter('key')}
                className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  historyFilter === 'key'
                    ? 'bg-white text-[#1B3358] shadow-xs'
                    : 'text-[#3D4552]'
                }`}
              >
                <Key className="w-3.5 h-3.5 text-[#EA5C0B]" />
                Історія ключа
              </button>
            </div>

            {historyFilter === 'machines' ? (
              <div className="space-y-2.5">
                {weeklyTopLeader && (
                  <div className="px-3 py-2 rounded-xl bg-gradient-to-r from-[#EFB548]/20 via-[#E8F1FA] to-[#D2E2F3]/50 border border-[#EFB548]/50 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Trophy className="w-3.5 h-3.5 text-[#EA5C0B] shrink-0" />
                      <span className="text-[11px] text-[#3D4552] truncate">
                        Лідер тижня:{' '}
                        <strong className="text-[#31313D]">
                          {weeklyTopLeader.employee.full_name}
                        </strong>
                      </span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#31313D] border border-[#D2E2F3] shrink-0">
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
                    const meta = getMachineMeta(b.resource);
                    const MachineIcon = meta.Icon;
                    const personAvatar = b.employee?.photo_url;

                    return (
                      <div
                        key={b.id}
                        className={`p-3 rounded-xl border border-[#E3ECF5] border-l-4 flex items-center justify-between gap-2 ${meta.rowTint}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {personAvatar ? (
                            <img
                              src={personAvatar}
                              alt=""
                              className="w-8 h-8 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#1B3358]/10 text-[#1B3358] font-bold flex items-center justify-center text-[10px] shrink-0">
                              {b.employee?.full_name?.slice(0, 2)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap mb-1">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md text-white inline-flex items-center gap-1 ${meta.badgeBg}`}
                              >
                                <MachineIcon className="w-3 h-3" /> {meta.shortTitle}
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
                        className="p-3 rounded-xl bg-[#E8F1FA]/70 border border-[#E3ECF5] flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {empAvatar ? (
                            <img
                              src={empAvatar}
                              alt=""
                              className="w-8 h-8 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#1B3358]/10 text-[#1B3358] font-bold flex items-center justify-center text-[10px] shrink-0">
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
                                  Повернув(ла) за батарею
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

      {/* МОДАЛКА: ПІДТВЕРДЖЕННЯ НАГАДУВАННЯ */}
      {remindConfirm && (() => {
        const { myBooking, prevBooking } = remindConfirm;
        const meta = getMachineMeta(myBooking.resource);
        const isDryer = myBooking.resource === 'dryer';
        const processPhrase = isDryer ? 'Твоя сушка' : 'Твоє прання';
        const endedWord = isDryer ? 'завершилась' : 'завершилось';
        const dayText = formatDateShort(prevBooking.end_time).toLowerCase();
        const endedAtText =
          dayText === 'сьогодні' || dayText === 'вчора'
            ? `${dayText} о ${formatTime(prevBooking.end_time)}`
            : `${formatDateShort(prevBooking.end_time)} о ${formatTime(prevBooking.end_time)}`;

        return (
          <div
            className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setRemindConfirm(null)}
          >
            <div
              className="w-full max-w-xs bg-white rounded-2xl border border-[#D2E2F3] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 bg-[#1B3358] text-white flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <Send className="w-4 h-4 text-[#FFE082]" />
                  Надіслати нагадування?
                </div>
                <button
                  type="button"
                  onClick={() => setRemindConfirm(null)}
                  className="p-1 rounded-lg hover:bg-white/15 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3.5">
                <div className="text-[11px] text-[#3D4552]">
                  Отримувач: <strong className="text-[#1B3358]">{prevBooking.employee?.full_name}</strong>
                </div>

                {/* Прев'ю повідомлення як у Telegram */}
                <div className="p-3 rounded-xl bg-[#F0F7FF] border border-[#BFDBFE] text-[11.5px] leading-relaxed text-[#1E293B] space-y-1.5">
                  <div className="font-bold">
                    🧺 {currentUser.full_name} просить забрати речі
                  </div>
                  <div>
                    {processPhrase} (<strong>{meta.shortTitle} ({meta.positionLabel.toLowerCase()})</strong>) {endedWord}{' '}
                    <strong>{endedAtText}</strong>.
                  </div>
                  <div>
                    Наступний учасник (кімн. №{currentUser.room_number}, слот із{' '}
                    {formatTime(myBooking.start_time)}) уже чекає 🙏
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setRemindConfirm(null)}
                    className="flex-1 py-2.5 px-3 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#3D4552] text-xs font-bold whitespace-nowrap transition"
                  >
                    Скасувати
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={async () => {
                      await handleRemindPreviousOwner(myBooking, prevBooking);
                      setRemindConfirm(null);
                    }}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1B3358] disabled:bg-[#94A3B8] text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition"
                  >
                    <Send className="w-3.5 h-3.5 shrink-0" />
                    Надіслати
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* МОДАЛКА: ОЦІНКА ТА ВІДГУК ⭐ */}
      {showFeedbackModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowFeedbackModal(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-[#D2E2F3] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#1B3358] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Star className="w-4 h-4 text-[#FFE082] fill-[#FFE082]" />
                Оцінити додаток
              </div>
              <button
                type="button"
                onClick={() => setShowFeedbackModal(false)}
                className="p-1 rounded-lg hover:bg-white/15 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {feedbackDone ? (
              <div className="p-6 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-[#019F6A] mx-auto" />
                <div className="text-sm font-bold text-[#1B3358]">Дякуємо за оцінку!</div>
                <p className="text-xs text-[#64748B]">Твій відгук допомагає робити бот кращим.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="p-4 space-y-4">
                <div className="text-center">
                  <p className="text-xs font-bold text-[#31313D] mb-2.5">
                    Подобається EE Wash Room? Оціни нас!
                  </p>
                  <div className="flex items-center justify-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFeedbackRating(star)}
                        className="p-1 transition-transform active:scale-90"
                        aria-label={`Оцінка ${star}`}
                      >
                        <Star
                          className={`w-7 h-7 transition-colors ${
                            star <= feedbackRating
                              ? 'text-[#F59E0B] fill-[#F59E0B]'
                              : 'text-[#CBD5E1]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[#3D4552] mb-1">
                    Що можна покращити? (необов'язково)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Напиши ідею або зауваження..."
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    className="w-full px-3 py-2 border border-[#D2E2F3] rounded-xl text-xs bg-white text-[#31313D] focus:outline-none focus:border-[#EA5C0B] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!feedbackRating || feedbackSending}
                  className="w-full py-2.5 bg-[#EA5C0B] hover:bg-[#1B3358] disabled:bg-[#CBD5E1] text-white text-xs font-bold rounded-xl transition"
                >
                  {feedbackSending ? 'Надсилаємо...' : 'Надіслати відгук'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* МОДАЛКА: РЕДАГУВАННЯ ЧАСУ ЗАПИСУ */}
      {editingBooking && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingBooking(null)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-[#D2E2F3] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#1B3358] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Pencil className="w-4 h-4 text-[#019F6A]" />
                Редагувати час
              </div>
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="p-1 rounded-lg hover:bg-white/15 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditBooking} className="p-4 space-y-4">
              {(() => {
                const meta = getMachineMeta(editingBooking.resource);
                const MachineIcon = meta.Icon;
                return (
                  <div className="p-2.5 rounded-xl bg-[#F1F5F9] border border-[#D2E2F3] flex items-center justify-between">
                    <span className="text-[11px] text-[#64748B]">Техніка:</span>
                    <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md text-white inline-flex items-center gap-1 ${meta.badgeBg}`}>
                      <MachineIcon className="w-3 h-3" /> {meta.shortTitle}
                    </span>
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-[#3D4552] mb-1">Початок</label>
                  <input
                    type="time"
                    required
                    value={editStartTime}
                    onChange={(e) => setEditStartTime(e.target.value)}
                    className="w-full px-3 py-2 border border-[#D2E2F3] rounded-xl text-xs font-bold bg-white text-[#31313D] focus:outline-none focus:border-[#019F6A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#3D4552] mb-1 flex items-center justify-between">
                    <span>Тривалість</span>
                    {editEndTimePreview && (
                      <span className="text-[10px] font-bold text-[#019F6A]">
                        до {editEndTimePreview}
                      </span>
                    )}
                  </label>
                  <select
                    value={editDuration}
                    onChange={(e) => setEditDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-[#D2E2F3] rounded-xl text-xs font-bold bg-white text-[#31313D] focus:outline-none focus:border-[#019F6A]"
                  >
                    {DURATION_OPTIONS.map((opt) => (
                      <option key={opt.minutes} value={opt.minutes}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {editMsg && (
                <div className="p-2.5 rounded-xl text-xs flex items-start gap-2 bg-[#D00000]/10 text-[#D00000] border border-[#D00000]/30">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{editMsg.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busyAction}
                className="w-full py-2.5 bg-[#019F6A] hover:bg-[#063025] text-white text-xs font-bold rounded-xl transition"
              >
                {busyAction ? 'Збереження...' : 'Зберегти новий час'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* МОДАЛКА: ДЕ КЛЮЧ (2 фото) */}
      {showKeyGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowKeyGuide(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-[#D2E2F3] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#1B3358] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Key className="w-4 h-4 text-[#FFE082]" />
                Де знаходиться ключ
              </div>
              <button
                type="button"
                onClick={() => setShowKeyGuide(false)}
                className="p-1 rounded-lg hover:bg-white/15 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 space-y-3">
              <div className="grid grid-cols-2 gap-1.5 bg-[#E8F1FA] p-1 rounded-xl">
                {KEY_PHOTOS.map((photo, idx) => (
                  <button
                    key={photo.src}
                    type="button"
                    onClick={() => setKeyPhotoIndex(idx)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition ${
                      keyPhotoIndex === idx
                        ? 'bg-[#1B3358] text-white shadow-xs'
                        : 'text-[#3D4552]'
                    }`}
                  >
                    Фото {idx + 1}
                  </button>
                ))}
              </div>

              <div className="rounded-xl overflow-hidden border border-[#D2E2F3] bg-[#0F172A]">
                <img
                  src={KEY_PHOTOS[keyPhotoIndex].src}
                  alt={KEY_PHOTOS[keyPhotoIndex].caption}
                  className="w-full max-h-[60vh] object-contain mx-auto"
                />
              </div>

              <p className="text-xs font-bold text-center text-[#31313D]">
                {KEY_PHOTOS[keyPhotoIndex].caption}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* МОДАЛКА: ДЕ ПОБУТОВА КІМНАТА (схема поверху) */}
      {showRoomMap && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-xs flex items-center justify-center p-2"
          onClick={() => setShowRoomMap(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl border border-[#D2E2F3] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#1B3358] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <MapPin className="w-4 h-4 text-[#FFE082]" />
                Де побутова кімната
              </div>
              <button
                type="button"
                onClick={() => setShowRoomMap(false)}
                className="p-1 rounded-lg hover:bg-white/15 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2 bg-white">
              <img
                src="/floor-plan.jpeg"
                alt="Схема, як дійти до побутової кімнати"
                className="w-full h-auto max-h-[82vh] object-contain rounded-xl"
              />
            </div>
          </div>
        </div>
      )}

      {/* МОДАЛКА НАЛАШТУВАНЬ ⚙️ */}
      {showSettings && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-[#D2E2F3] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#1B3358] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Settings className="w-4 h-4" />
                Налаштування
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="p-1 rounded-lg hover:bg-white/15 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#31313D] mb-1.5">
                  Номер твоєї кімнати (формат X-XXX):
                </label>
                <RoomNumberInput
                  valueDigits={settingsRoomDigits}
                  onChangeDigits={setSettingsRoomDigits}
                />
              </div>

              <button
                type="button"
                onClick={() => setSettingsNotifications((prev) => !prev)}
                className={`w-full p-3 rounded-xl border flex items-center justify-between gap-2 transition ${
                  settingsNotifications
                    ? 'bg-[#CBDCD7]/35 border-[#508B7C] text-[#063025]'
                    : 'bg-[#F1F5F9] border-[#D2E2F3] text-[#3D4552]'
                }`}
              >
                <div className="flex items-center gap-2.5 text-left">
                  {settingsNotifications ? (
                    <Bell className="w-4 h-4 text-[#019F6A] shrink-0" />
                  ) : (
                    <BellOff className="w-4 h-4 text-[#9299A2] shrink-0" />
                  )}
                  <div>
                    <div className="text-xs font-bold">Сповіщення в Telegram</div>
                    <div className="text-[10px] opacity-80">
                      Нагадування за 15 хв до старту і кінця
                    </div>
                  </div>
                </div>
                <span
                  className={`w-9 h-5 rounded-full p-0.5 transition flex items-center shrink-0 ${
                    settingsNotifications ? 'bg-[#019F6A] justify-end' : 'bg-[#CBD5E1] justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                </span>
              </button>

              {settingsMsg && (
                <div
                  className={`p-2 rounded-lg text-xs text-center font-bold ${
                    settingsMsg.type === 'error'
                      ? 'bg-[#D00000]/10 text-[#D00000]'
                      : 'bg-[#CBDCD7]/60 text-[#063025]'
                  }`}
                >
                  {settingsMsg.text}
                </div>
              )}

              <button
                type="submit"
                disabled={busyAction}
                className="w-full py-2.5 bg-[#EA5C0B] hover:bg-[#1B3358] text-white text-xs font-bold rounded-xl transition"
              >
                {busyAction ? 'Збереження...' : 'Зберегти зміни'}
              </button>

              <div className="pt-2 border-t border-[#E3ECF5]">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2 rounded-xl border border-[#D00000]/30 bg-[#D00000]/5 hover:bg-[#D00000]/10 text-[#D00000] text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Вийти / Змінити акаунт
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ФУТЕР */}
      <footer className="px-4 pt-3 pb-4 flex items-center justify-between text-[11px] text-[#9299A2]">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/logo.png"
            alt="Elementum Energy"
            className="w-5 h-5 rounded-md object-cover shrink-0"
          />
          <span className="text-[10.5px] tracking-wide truncate">
            Created by <span className="font-semibold text-[#3D4552]">Heorhii SAVIUK</span>
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setFeedbackDone(false);
              setShowFeedbackModal(true);
            }}
            className="inline-flex items-center gap-1 text-[#D97706] hover:text-[#B45309] font-medium transition"
          >
            <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            Оцінити
          </button>

          <a
            href="https://t.me/y_uurih"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#3764B0] hover:text-[#EA5C0B] font-medium transition"
          >
            <LifeBuoy className="w-3.5 h-3.5" />
            Підтримка
          </a>
        </div>
      </footer>
    </div>
  );
}