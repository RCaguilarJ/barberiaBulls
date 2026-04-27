/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Scissors, 
  User, 
  Star, 
  MapPin, 
  Calendar, 
  Clock, 
  Phone, 
  Instagram, 
  Check, 
  ChevronRight,
  TrendingUp,
  Award,
  Zap,
  Coffee,
  ClipboardList
} from 'lucide-react';

// Types
interface Barber {
  id: string;
  name: string;
  specialty: string;
  rating: number;
  badge?: string;
}

interface Service {
  id: string;
  name: string;
  description: string;
  price: number;
  icon: string;
  tag?: string;
}

interface Addon {
  id: string;
  name: string;
  price: number;
  icon: string;
}

interface Appointment {
  id: string;
  clientName: string;
  phone: string;
  date: string;
  time: string;
  barberId: string;
  serviceId: string;
  addonIds: string[];
  totalPrice: number;
  createdAt: string;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || '';
const FEATURED_BARBER_IMAGE = '/featured-barber.jpg';
const BULLS_LOGO = '/bulls-logo.svg';

const parseAppointmentDateTime = (date: string, time: string) => {
  const [timePart, modifier] = time.split(' ');
  const [rawHours, minutes] = timePart.split(':').map(Number);

  let hours = rawHours;
  if (modifier === 'PM' && hours !== 12) {
    hours += 12;
  }
  if (modifier === 'AM' && hours === 12) {
    hours = 0;
  }

  const appointmentDate = new Date(`${date}T00:00:00`);
  appointmentDate.setHours(hours, minutes, 0, 0);
  return appointmentDate;
};

const sortAppointments = (appointments: Appointment[]) =>
  [...appointments].sort(
    (a, b) =>
      parseAppointmentDateTime(a.date, a.time).getTime() -
      parseAppointmentDateTime(b.date, b.time).getTime(),
  );

const BarberImage = ({ className }: { className: string }) => (
  <img
    src={FEATURED_BARBER_IMAGE}
    alt="Interior de la barberia"
    className={className}
    loading="lazy"
    onError={(event) => {
      const target = event.currentTarget;
      target.style.display = 'none';
      const fallback = target.nextElementSibling as HTMLElement | null;
      if (fallback) {
        fallback.style.display = 'flex';
      }
    }}
  />
);

const BrandLogo = ({ className }: { className: string }) => (
  <img
    src={BULLS_LOGO}
    alt="Barberstudio Bull's"
    className={className}
    loading="lazy"
  />
);

const BARBERS: Barber[] = [
  { id: '1', name: 'El Toro', specialty: 'Fundador · Fades · Navaja', rating: 5.0, badge: 'Top' },
  { id: '2', name: 'Victor', specialty: 'Diseños · Barba · Texturas', rating: 4.9, badge: 'Top' },
  { id: '3', name: 'Mateo', specialty: 'Clásicos · Taper · Kids', rating: 4.8, badge: 'Nuevo' },
  { id: '4', name: 'Daniel', specialty: 'Coloración · Fades · Styling', rating: 4.8, badge: 'Top' },
];

const AVAILABLE_BARBERS = BARBERS.slice(0, 1);

const SERVICES: Service[] = [
  { id: '1', name: 'Signature Fade', description: 'Desvanecido · Navaja · Acabado', price: 150, icon: '✂️', tag: 'Popular' },
  { id: '2', name: 'Fade + Hot Towel', description: 'Rasurado con toalla caliente', price: 220, icon: '🪒', tag: 'Bestseller' },
  { id: '3', name: 'Beard Sculpt & Shape', description: 'Diseño · Perfilado · Aceite', price: 120, icon: '🧔', tag: 'Barba' },
  { id: '4', name: 'Classic Taper', description: 'Tijera y máquina · Perfil limpio', price: 130, icon: '💈', tag: 'Clásico' },
  { id: '5', name: 'Kids First Taper', description: 'Para los más pequeños del crew', price: 90, icon: '👶', tag: 'Kids' },
  { id: '6', name: 'Experiencia Bull\'s', description: 'Corte · Barba · Tratamiento', price: 350, icon: '👑', tag: 'Premium' },
];

const ADDONS: Addon[] = [
  { id: '1', name: 'Tratamiento Capilar', price: 80, icon: '💆' },
  { id: '2', name: 'Beard Oil Finish', price: 50, icon: '🫧' },
  { id: '3', name: 'Eyebrow Threading', price: 60, icon: '✨' },
  { id: '4', name: 'Straight-Edge Lineup', price: 40, icon: '📐' },
  { id: '5', name: 'Hot Towel Wrap', price: 50, icon: '🔥' },
  { id: '6', name: 'Pomade Styling', price: 35, icon: '💧' },
];

export default function App() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState('');
  const [selectedBarber, setSelectedBarber] = useState<string>('');
  const [selectedService, setSelectedService] = useState<string>('');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [barberFilter, setBarberFilter] = useState<string>('all');
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', date: '', time: '' });

  const toggleAddon = (id: string) => {
    setSelectedAddons(prev => 
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  };

  const formatAppointmentDate = (date: string) =>
    new Intl.DateTimeFormat('es-MX', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(`${date}T12:00:00`));

  const getBarberName = (barberId: string) =>
    AVAILABLE_BARBERS.find(barber => barber.id === barberId)?.name || 'Cualquiera disponible';

  const getServiceName = (serviceId: string) =>
    SERVICES.find(service => service.id === serviceId)?.name || 'Servicio no disponible';

  const loadAppointments = async () => {
    try {
      setAppointmentsLoading(true);
      setAppointmentsError('');

      const response = await fetch(`${API_BASE_URL}/api/appointments`);
      if (!response.ok) {
        throw new Error('No se pudieron cargar las citas.');
      }

      const data = (await response.json()) as { appointments?: Appointment[] };
      setAppointments(sortAppointments(data.appointments || []));
    } catch (error) {
      setAppointmentsError(error instanceof Error ? error.message : 'No se pudieron cargar las citas.');
    } finally {
      setAppointmentsLoading(false);
    }
  };

  useEffect(() => {
    void loadAppointments();
  }, []);

  const handleBooking = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.phone || !selectedService || !form.date || !form.time) {
      alert('Por favor completa todos los campos.');
      return;
    }

    try {
      setIsSubmittingBooking(true);

      const response = await fetch(`${API_BASE_URL}/api/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          clientName: form.name,
          phone: form.phone,
          date: form.date,
          time: form.time,
          barberId: selectedBarber,
          serviceId: selectedService,
          addonIds: selectedAddons,
          totalPrice,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'No se pudo guardar la cita.');
      }

      const data = (await response.json()) as { appointment: Appointment };
      setAppointments(prev => sortAppointments([...prev, data.appointment]));
      setAppointmentsError('');
      setBookingSuccess(true);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'No se pudo guardar la cita.');
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  const totalPrice = useMemo(() => {
    const servicePrice = SERVICES.find(s => s.id === selectedService)?.price || 0;
    const addonsPrice = selectedAddons.reduce((acc, id) => acc + (ADDONS.find(a => a.id === id)?.price || 0), 0);
    return servicePrice + addonsPrice;
  }, [selectedService, selectedAddons]);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const upcomingAppointments = useMemo(
    () =>
      appointments.filter(
        appointment => parseAppointmentDateTime(appointment.date, appointment.time).getTime() >= Date.now(),
      ),
    [appointments],
  );

  const todayAppointments = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return appointments.filter(appointment => appointment.date === today);
  }, [appointments]);

  const unassignedAppointments = useMemo(
    () => appointments.filter(appointment => !appointment.barberId),
    [appointments],
  );

  const filteredAppointments = useMemo(() => {
    if (barberFilter === 'all') {
      return upcomingAppointments;
    }

    if (barberFilter === 'unassigned') {
      return upcomingAppointments.filter(appointment => !appointment.barberId);
    }

    return upcomingAppointments.filter(appointment => appointment.barberId === barberFilter);
  }, [barberFilter, upcomingAppointments]);

  const featuredBarber = AVAILABLE_BARBERS[0];

  return (
    <div className="min-h-screen selection:bg-gold selection:text-dark">
      {/* Navigation */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-dark/95 backdrop-blur-md border-b border-gold/10">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <button
            type="button"
            className="cursor-pointer"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth'})}
            aria-label="Ir al inicio"
          >
            <BrandLogo className="h-12 w-auto drop-shadow-[0_0_12px_rgba(201,168,76,0.08)]" />
          </button>
          
          <ul className="hidden md:flex items-center gap-10">
            {['Barberos', 'Servicios', 'Add-ons', 'Reseñas'].map((item) => (
              <li key={item}>
                <button 
                  onClick={() => scrollTo(item.toLowerCase().replace('-', ''))}
                  className="text-[10px] uppercase tracking-[3px] text-muted hover:text-cream transition-colors"
                >
                  {item}
                </button>
              </li>
            ))}
            <li>
              <button
                onClick={() => scrollTo('panel-barbero')}
                className="text-[10px] uppercase tracking-[3px] text-gold hover:text-gold-light transition-colors"
              >
                Panel barbero
              </button>
            </li>
          </ul>

          <button 
            onClick={() => scrollTo('booking')}
            className="bg-gold text-dark border-none px-6 py-2.5 font-sans text-[10px] tracking-[3px] uppercase font-bold hover:bg-gold-light transition-all active:scale-95"
          >
            Agenda tu cita
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-40 pb-20 px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="text-[9px] uppercase tracking-[5px] text-gold mb-6">Est. 2020 · Guadalajara, Jal.</div>
            <BrandLogo className="h-28 md:h-36 w-auto mb-6 opacity-95" />
            <h1 className="text-5xl md:text-7xl leading-[1.05] mb-8">
              Todo corte.<br />Todo estilo.<br /><em>Un solo lugar.</em>
            </h1>
            <p className="text-muted text-sm leading-relaxed max-w-md mb-10 tracking-wide">
              Las tijeras llegan puntuales. Cada corte lleva una firma clara, un estilo consistente y una experiencia pensada alrededor de un solo maestro de cabina.
            </p>
            
            <div className="flex flex-wrap gap-4 mb-16">
              <button 
                onClick={() => scrollTo('booking')}
                className="bg-gold text-dark px-8 py-3.5 text-[10px] uppercase tracking-[3px] font-bold hover:bg-gold-light transition-all active:scale-95 shadow-[0_0_20px_rgba(201,168,76,0.15)]"
              >
                Agenda tu cita
              </button>
              <button 
                onClick={() => scrollTo('services')}
                className="bg-transparent text-cream border border-gold/30 px-8 py-3.5 text-[10px] uppercase tracking-[3px] font-bold hover:border-gold transition-all"
              >
                Ver servicios
              </button>
            </div>

            <div className="flex gap-12">
              {[
                { num: '1', label: 'Barbero residente' },
                { num: '4.9★', label: 'Calificación' },
                { num: '2.4K+', label: 'Clientes' },
              ].map((stat, i) => (
                <div key={i}>
                  <div className="font-display text-3xl mb-1">{stat.num}</div>
                  <div className="text-[9px] uppercase tracking-[3px] text-muted">{stat.label}</div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative hidden lg:flex justify-center"
          >
            <div className="bg-dark-secondary border border-gold/20 p-8 w-[320px] shadow-2xl relative z-10">
              <div className="text-[9px] uppercase tracking-[3px] text-gold mb-6 flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
                Reserva tu cita
              </div>
              <div className="space-y-3">
                {[
                  { name: 'El Toro · Signature Fade', time: '10:00 AM', status: 'confirmed' },
                  { name: 'Victor · Fade + Hot Towel', time: '11:30 AM', status: 'pending' },
                  { name: 'Mateo · Classic Taper', time: '01:00 PM', status: 'pending' },
                ].map((row, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 bg-dark-tertiary border border-gold/5 group hover:border-gold/20 transition-all cursor-default">
                    <div className={`w-2 h-2 rounded-full ${row.status === 'confirmed' ? 'bg-gold' : 'bg-muted'}`} />
                    <span className="text-[11px] tracking-wider truncate flex-1">{row.name}</span>
                    <span className="text-[10px] text-muted font-light">{row.time}</span>
                  </div>
                ))}
                <button 
                  onClick={() => scrollTo('booking')}
                  className="w-full bg-gold text-dark py-3.5 mt-4 text-[10px] uppercase tracking-[3px] font-bold hover:bg-gold-light transition-all flex items-center justify-center gap-2 group"
                >
                  Confirmar <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
            {/* Decorative circles */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] border border-gold/5 rounded-full" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] border border-gold/5 rounded-full" />
          </motion.div>
        </div>
      </section>

      <div className="h-px w-full bg-linear-to-r from-transparent via-gold/30 to-transparent my-10" />

      {/* Barberos Section */}
      <section id="barberos" className="hidden py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
            <div>
              <div className="text-[9px] uppercase tracking-[5px] text-gold mb-4">Nuestro barbero</div>
              <h2 className="text-4xl md:text-5xl leading-tight">Conoce a tu<br /><em>próximo barbero.</em></h2>
            </div>
            <p className="text-muted text-xs leading-relaxed max-w-[280px] tracking-wider uppercase">
              Cada uno es un especialista. Revisa su estilo, disponibilidad y elige el que habla tu lenguaje.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {BARBERS.map((barber) => (
              <motion.div 
                key={barber.id}
                whileHover={{ y: -10 }}
                className="bg-dark-secondary border border-gold/10 overflow-hidden group hover:border-gold/30 transition-all cursor-pointer"
              >
                <div className="aspect-[4/5] bg-dark-tertiary relative flex items-center justify-center overflow-hidden">
                  <User className="w-20 h-20 text-gold/10 group-hover:text-gold/20 transition-colors" />
                  {barber.badge && (
                    <div className="absolute top-4 right-4 bg-dark border border-gold/40 text-[8px] uppercase tracking-widest text-gold px-2.5 py-1">
                      {barber.badge}
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <h3 className="text-lg mb-1 leading-none">{barber.name}</h3>
                  <p className="text-[9px] uppercase tracking-[2px] text-muted mb-4">{barber.specialty}</p>
                  <div className="flex gap-1 mb-6 text-gold text-[10px]">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-3 h-3 fill-gold ${i >= Math.floor(barber.rating) ? 'opacity-30' : ''}`} />
                    ))}
                  </div>
                  <button 
                    onClick={() => {
                      setSelectedBarber(barber.id);
                      scrollTo('booking');
                    }}
                    className="w-full py-2.5 border border-gold/20 text-gold text-[9px] uppercase tracking-[3px] hover:bg-gold hover:text-dark transition-all"
                  >
                    Agendar con él
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {featuredBarber ? (
        <section className="py-20 px-6">
          <div className="max-w-7xl mx-auto">
            <div className="grid xl:grid-cols-[0.9fr_1.1fr] gap-10 xl:gap-16 items-center">
              <div>
                <div className="text-[9px] uppercase tracking-[5px] text-gold mb-4">Nuestro barbero</div>
                <h2 className="text-4xl md:text-6xl leading-[0.95] mb-6">
                  Un solo maestro.<br /><em>Todo el sello.</em>
                </h2>
                <p className="text-muted text-sm leading-relaxed max-w-xl mb-10 tracking-wide">
                  Una sola firma, una cabina enfocada y una experiencia mas clara para tu cliente: conocer al barbero,
                  ver su estilo y reservar con el directamente, con una composicion mas cercana al template editorial
                  que compartiste.
                </p>

                <div className="grid sm:grid-cols-3 gap-4 mb-10">
                  {[
                    { value: '12+', label: 'Anos en cabina' },
                    { value: '4.9', label: 'Rating promedio' },
                    { value: 'Fade', label: 'Firma principal' },
                  ].map((item) => (
                    <div key={item.label} className="border border-gold/10 bg-dark-secondary px-5 py-6">
                      <div className="text-3xl font-display text-gold mb-2">{item.value}</div>
                      <div className="text-[9px] uppercase tracking-[3px] text-muted">{item.label}</div>
                    </div>
                  ))}
                </div>

                <div className="border border-gold/15 bg-dark-secondary/80 p-8 relative overflow-hidden">
                  <div className="absolute inset-x-8 top-0 h-px bg-linear-to-r from-transparent via-gold/40 to-transparent" />
                  <div className="flex flex-wrap items-start justify-between gap-6 mb-6">
                    <div>
                      <div className="text-[9px] uppercase tracking-[4px] text-gold mb-3">Perfil</div>
                      <h3 className="text-3xl leading-none">{featuredBarber.name}</h3>
                    </div>
                    <div className="border border-gold/20 px-3 py-2 text-[8px] uppercase tracking-[4px] text-gold">
                      Signature
                    </div>
                  </div>

                  <p className="text-[10px] uppercase tracking-[3px] text-muted mb-4">{featuredBarber.specialty}</p>
                  <div className="flex gap-1 mb-8 text-gold text-[10px]">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-3.5 h-3.5 fill-gold ${i >= Math.floor(featuredBarber.rating) ? 'opacity-30' : ''}`} />
                    ))}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 text-sm text-cream/90">
                    <div className="border border-gold/10 bg-dark/50 p-4">
                      <div className="text-[9px] uppercase tracking-[3px] text-gold mb-2">Enfoque</div>
                      Cortes ejecutivos, fades con navaja y acabados con detalle fino.
                    </div>
                    <div className="border border-gold/10 bg-dark/50 p-4">
                      <div className="text-[9px] uppercase tracking-[3px] text-gold mb-2">Experiencia</div>
                      Trato directo, lectura de rostro y recomendacion segun textura, volumen y rutina.
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedBarber(featuredBarber.id);
                      scrollTo('booking');
                    }}
                    className="mt-8 w-full sm:w-auto px-8 py-3 border border-gold/30 text-gold text-[10px] uppercase tracking-[4px] hover:bg-gold hover:text-dark transition-all"
                  >
                    Agendar con {featuredBarber.name}
                  </button>
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.7 }}
                className="relative min-h-[620px]"
              >
                <div className="absolute inset-0 border border-gold/10 bg-dark-secondary/50" />
                <div className="absolute inset-x-6 top-6 h-[220px] border border-gold/10 bg-[linear-gradient(135deg,rgba(201,168,76,0.26),rgba(13,13,13,0.45)),radial-gradient(circle_at_top,rgba(245,237,216,0.18),transparent_50%)] overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02),rgba(0,0,0,0.42))]" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
                    <div className="text-[10px] uppercase tracking-[6px] text-gold mb-4">Bull's Signature Cut</div>
                    <div className="font-display text-5xl md:text-6xl text-white leading-none mb-4">
                      Barber<br />Studio
                    </div>
                    <div className="text-[10px] uppercase tracking-[4px] text-cream/80">
                      fade - barba - navaja - estilo clasico
                    </div>
                  </div>
                </div>

                <div className="absolute left-0 top-32 w-[68%] h-[360px] border border-gold/15 bg-[radial-gradient(circle_at_30%_20%,rgba(201,168,76,0.28),transparent_34%),linear-gradient(145deg,rgba(32,26,16,0.95),rgba(18,18,18,0.96))] shadow-2xl overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03),transparent_20%,rgba(0,0,0,0.28))]" />
                  <div className="absolute inset-0">
                    <BarberImage className="h-full w-full object-cover opacity-80" />
                    <div className="hidden h-full w-full items-center justify-center">
                      <User className="w-32 h-32 text-gold/20" />
                    </div>
                  </div>
                  <div className="absolute left-6 bottom-6 right-6">
                    <div className="text-[8px] uppercase tracking-[4px] text-gold mb-2">Master Barber</div>
                    <div className="text-4xl font-display leading-none">{featuredBarber.name}</div>
                    <div className="text-[10px] uppercase tracking-[3px] text-cream/70 mt-3">
                      Direccion creativa y ejecucion completa del servicio
                    </div>
                  </div>
                </div>

                <div className="absolute right-0 top-52 w-[43%] h-[190px] border border-gold/15 bg-[linear-gradient(135deg,rgba(201,168,76,0.35),rgba(24,24,24,0.95))] shadow-xl">
                  <div className="absolute inset-0 flex flex-col justify-end p-5">
                    <div className="text-[8px] uppercase tracking-[4px] text-dark/80 mb-2">Servicio estrella</div>
                    <div className="text-2xl font-display text-dark">Signature Fade</div>
                    <div className="text-[10px] uppercase tracking-[3px] text-dark/70 mt-2">Perfilado limpio y textura definida</div>
                  </div>
                </div>

                <div className="absolute right-10 bottom-0 w-[50%] h-[240px] border border-gold/15 bg-[linear-gradient(160deg,rgba(31,24,15,0.98),rgba(13,13,13,0.95))] shadow-xl">
                  <div className="absolute inset-0 flex flex-col justify-between p-6">
                    <div>
                      <div className="text-[8px] uppercase tracking-[4px] text-gold mb-3">Disponibilidad</div>
                      <div className="text-3xl font-display text-white leading-none">Martes a<br />Sabado</div>
                    </div>
                    <div className="text-[10px] uppercase tracking-[3px] text-cream/70">
                      10:00 AM - 7:00 PM
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      ) : null}

      <div className="h-px w-full bg-linear-to-r from-transparent via-gold/30 to-transparent my-10" />

      {/* Services Section */}
      <section id="servicios" className="py-20 px-6 bg-dark-secondary/30">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
            <div>
              <div className="text-[9px] uppercase tracking-[5px] text-gold mb-4">El menú</div>
              <h2 className="text-4xl md:text-5xl leading-tight">Construye tu<br /><em>visita perfecta.</em></h2>
            </div>
            <p className="text-muted text-xs leading-relaxed max-w-[280px] tracking-wider uppercase">
              Filtra por precio, duración y resultado. Cada servicio vale su precio — el acabado lo dice todo.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[1px] bg-gold/10">
            {SERVICES.map((service) => (
              <motion.div 
                key={service.id}
                whileHover={{ backgroundColor: 'rgba(201, 168, 76, 0.03)' }}
                className="bg-dark-secondary p-10 relative overflow-hidden group cursor-pointer"
                onClick={() => {
                  setSelectedService(service.id);
                  scrollTo('booking');
                }}
              >
                <div className="text-4xl mb-6 relative z-10 grayscale group-hover:grayscale-0 transition-all duration-500">
                  {service.icon}
                </div>
                {service.tag && (
                  <div className="absolute top-6 left-6 bg-dark border border-gold/40 text-[8px] uppercase tracking-widest text-gold px-2.5 py-1">
                    {service.tag}
                  </div>
                )}
                <div className="absolute top-6 right-6 text-[8px] uppercase tracking-[2px] text-muted group-hover:text-gold transition-colors">
                  Cómo se hace
                </div>
                <h3 className="text-xl mb-2">{service.name}</h3>
                <p className="text-[11px] tracking-tighter text-muted mb-4">{service.description}</p>
                <div className="text-gold text-xs tracking-[2px] uppercase">desde ${service.price}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <div className="h-px w-full bg-linear-to-r from-transparent via-gold/30 to-transparent my-10" />

      {/* Add-ons Section */}
      <section id="addons" className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
            <div>
              <div className="text-[9px] uppercase tracking-[5px] text-gold mb-4">El extra</div>
              <h2 className="text-4xl md:text-5xl leading-tight">Incluido en<br /><em>cada gran visita.</em></h2>
            </div>
            <p className="text-muted text-xs leading-relaxed max-w-[280px] tracking-wider uppercase">
              Agrega cualquiera de estos a tu servicio. Cada add-on está incluido en tu stack de reserva.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-12">
            {ADDONS.map((addon) => {
              const isActive = selectedAddons.includes(addon.id);
              return (
                <button
                  key={addon.id}
                  onClick={() => toggleAddon(addon.id)}
                  className={`p-6 border text-center transition-all relative ${
                    isActive ? 'bg-dark-tertiary border-gold shadow-[0_0_15px_rgba(201,168,76,0.1)]' : 'bg-dark-secondary border-gold/10 hover:border-gold/30'
                  }`}
                >
                  <div className="absolute top-2 right-2 w-4 h-4 border border-gold/20 flex items-center justify-center text-[8px]">
                    {isActive ? <Check className="w-2 h-2 text-gold" /> : '+'}
                  </div>
                  <div className="text-2xl mb-3">{addon.icon}</div>
                  <div className="text-[10px] tracking-wider mb-1 line-clamp-1">{addon.name}</div>
                  <div className="text-[9px] text-gold uppercase">+${addon.price}</div>
                </button>
              );
            })}
          </div>

          <div className="bg-dark-secondary border border-gold/10 p-8 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex gap-4 items-center">
              <div className="w-12 h-12 rounded-full bg-gold/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-gold" />
              </div>
              <div>
                <div className="text-sm tracking-wide">¿Listo para armar tu stack?</div>
                <p className="text-[10px] text-muted uppercase tracking-[1px] mt-1">Elige un barbero, selecciona tu servicio y agrega tus extras. Sin complicaciones.</p>
              </div>
            </div>
            <button 
              onClick={() => scrollTo('booking')}
              className="bg-gold text-dark px-10 py-3 text-[10px] tracking-[3px] uppercase font-bold hover:bg-gold-light transition-all active:scale-95"
            >
              Empezar a construir
            </button>
          </div>
        </div>
      </section>

      {/* Reviews Section */}
      <section id="reseñas" className="py-20 px-6 bg-dark-secondary/20">
        <div className="max-w-7xl mx-auto text-center">
          <div className="text-[9px] uppercase tracking-[5px] text-gold mb-4">Clientes satisfechos</div>
          <h2 className="text-4xl md:text-5xl mb-16">Escuchado desde<br /><em>la banca de espera.</em></h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { name: 'Miguel Rodríguez', text: '"El mejor corte que me han dado en años. El Toro sabe exactamente lo que uno quiere sin tener que explicar demasiado."', initials: 'MR' },
              { name: 'Andrés Castillo', text: '"Vine por el fade, me quedé por el ambiente. El lugar tiene un vibe único — profesional pero con personalidad. Sin duda mi barbería fija."', initials: 'AC', featured: true },
              { name: 'Luis Vargas', text: '"El hot towel wrap fue un descubrimiento. Ya no me imagino un corte sin él. El servicio al cliente es de primera."', initials: 'LV' },
            ].map((review, i) => (
              <div 
                key={i}
                className={`p-8 text-left border relative ${
                  review.featured ? 'bg-dark-tertiary border-gold/40' : 'bg-dark border-gold/10'
                }`}
              >
                <div className="flex items-center gap-4 mb-6">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-display ${
                    review.featured ? 'bg-gold text-dark' : 'bg-gold/10 text-gold border border-gold/30'
                  }`}>
                    {review.initials}
                  </div>
                  <div>
                    <h4 className="text-sm font-display mb-1">{review.name}</h4>
                    <div className="flex gap-0.5 text-gold text-[8px]">
                      {[...Array(5)].map((_, j) => <Star key={j} className="w-2.5 h-2.5 fill-gold" />)}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted leading-relaxed font-serif italic tracking-wide">
                  {review.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Ribbon */}
      <div className="border-y border-gold/15 bg-dark">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4">
          {[
            { n: '2,400+', l: 'Clientes atendidos', icon: Award },
            { n: '4.9/5', l: 'Calificación', icon: Star },
            { n: '98%', l: 'Clientes recurrentes', icon: Zap },
            { n: '<10min', l: 'Tiempo de espera', icon: Clock },
          ].map((s, i) => (
            <div key={i} className="py-12 text-center border-r border-gold/10 last:border-0">
              <div className="flex justify-center mb-2">
                <s.icon className="w-4 h-4 text-gold/30" />
              </div>
              <div className="text-3xl font-display mb-1">{s.n.split('').map((char, j) => char === char.toUpperCase() ? <em key={j} className="not-italic text-gold">{char}</em> : char)}</div>
              <div className="text-[9px] uppercase tracking-[3px] text-muted">{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Barber Dashboard Section */}
      <section id="panel-barbero" className="py-24 px-6 bg-dark-secondary/30">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14">
            <div>
              <div className="text-[9px] uppercase tracking-[5px] text-gold mb-4">Vista operativa</div>
              <h2 className="text-4xl md:text-5xl leading-tight">Panel del <em>barbero.</em></h2>
            </div>
            <p className="text-muted text-xs leading-relaxed max-w-md tracking-wider uppercase">
              Aqui se reflejan las citas creadas desde la pagina principal. El equipo puede revisar la agenda y detectar asignaciones pendientes.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3 mb-10">
            {[
              {
                title: 'Citas registradas',
                value: appointments.length,
                note: 'Todas las reservas guardadas',
                icon: ClipboardList,
              },
              {
                title: 'Citas de hoy',
                value: todayAppointments.length,
                note: 'Turnos programados para hoy',
                icon: Calendar,
              },
              {
                title: 'Sin barbero asignado',
                value: unassignedAppointments.length,
                note: 'Reservas con opcion cualquiera',
                icon: User,
              },
            ].map(card => (
              <div key={card.title} className="bg-dark border border-gold/10 p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[9px] uppercase tracking-[4px] text-muted mb-3">{card.title}</div>
                    <div className="text-4xl font-display mb-2">{card.value}</div>
                    <div className="text-[10px] uppercase tracking-[2px] text-gold">{card.note}</div>
                  </div>
                  <div className="w-12 h-12 border border-gold/20 bg-gold/5 flex items-center justify-center">
                    <card.icon className="w-5 h-5 text-gold" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-dark border border-gold/15 p-6 md:p-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
              <div>
                <div className="text-[9px] uppercase tracking-[4px] text-gold mb-3">Agenda proxima</div>
                <h3 className="text-2xl">Citas por atender</h3>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => setBarberFilter('all')}
                  className={`px-4 py-2 text-[10px] uppercase tracking-[3px] border transition-colors ${
                    barberFilter === 'all'
                      ? 'bg-gold text-dark border-gold'
                      : 'border-gold/20 text-gold hover:border-gold/40'
                  }`}
                >
                  Todas
                </button>
                <button
                  onClick={() => setBarberFilter('unassigned')}
                  className={`px-4 py-2 text-[10px] uppercase tracking-[3px] border transition-colors ${
                    barberFilter === 'unassigned'
                      ? 'bg-gold text-dark border-gold'
                      : 'border-gold/20 text-gold hover:border-gold/40'
                  }`}
                >
                  Sin asignar
                </button>
                {AVAILABLE_BARBERS.map(barber => (
                  <button
                    key={barber.id}
                    onClick={() => setBarberFilter(barber.id)}
                    className={`px-4 py-2 text-[10px] uppercase tracking-[3px] border transition-colors ${
                      barberFilter === barber.id
                        ? 'bg-gold text-dark border-gold'
                        : 'border-gold/20 text-gold hover:border-gold/40'
                    }`}
                  >
                    {barber.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {appointmentsLoading ? (
                <div className="border border-dashed border-gold/20 bg-dark-secondary p-12 text-center">
                  <div className="text-[10px] uppercase tracking-[4px] text-gold mb-4">Cargando agenda</div>
                  <p className="text-muted text-sm max-w-md mx-auto leading-relaxed">
                    Consultando las citas registradas en el backend.
                  </p>
                </div>
              ) : appointmentsError ? (
                <div className="border border-dashed border-red-400/30 bg-dark-secondary p-12 text-center">
                  <div className="text-[10px] uppercase tracking-[4px] text-red-300 mb-4">No se pudo cargar la agenda</div>
                  <p className="text-muted text-sm max-w-md mx-auto leading-relaxed mb-6">
                    {appointmentsError}
                  </p>
                  <button
                    onClick={() => void loadAppointments()}
                    className="border border-gold/20 px-5 py-2 text-[10px] uppercase tracking-[3px] text-gold hover:border-gold/40 transition-colors"
                  >
                    Reintentar
                  </button>
                </div>
              ) : filteredAppointments.length > 0 ? (
                filteredAppointments.map(appointment => {
                  const serviceName = getServiceName(appointment.serviceId);
                  const addons = appointment.addonIds
                    .map(addonId => ADDONS.find(addon => addon.id === addonId)?.name)
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <div
                      key={appointment.id}
                      className="grid gap-4 lg:grid-cols-[180px_1fr_170px] border border-gold/10 bg-dark-secondary p-5"
                    >
                      <div className="border border-gold/10 bg-dark p-4">
                        <div className="text-[9px] uppercase tracking-[3px] text-muted mb-3">Horario</div>
                        <div className="text-xl font-display">{appointment.time}</div>
                        <div className="text-[10px] uppercase tracking-[2px] text-gold mt-2">
                          {formatAppointmentDate(appointment.date)}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div>
                            <h4 className="text-xl">{appointment.clientName}</h4>
                            <div className="text-[10px] uppercase tracking-[2px] text-muted mt-1">
                              {getBarberName(appointment.barberId)}
                            </div>
                          </div>
                          <div className="text-left md:text-right">
                            <div className="text-[9px] uppercase tracking-[3px] text-muted">Telefono</div>
                            <a href={`tel:${appointment.phone}`} className="text-gold hover:text-gold-light transition-colors">
                              {appointment.phone}
                            </a>
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-3 text-sm">
                          <div className="border border-gold/10 bg-dark p-4">
                            <div className="text-[9px] uppercase tracking-[3px] text-muted mb-2">Servicio</div>
                            <div>{serviceName}</div>
                          </div>
                          <div className="border border-gold/10 bg-dark p-4">
                            <div className="text-[9px] uppercase tracking-[3px] text-muted mb-2">Extras</div>
                            <div>{addons || 'Sin add-ons'}</div>
                          </div>
                        </div>
                      </div>

                      <div className="border border-gold/10 bg-dark p-4 flex flex-col justify-between gap-4">
                        <div>
                          <div className="text-[9px] uppercase tracking-[3px] text-muted mb-2">Cobro estimado</div>
                          <div className="text-3xl font-display text-gold">${appointment.totalPrice}</div>
                        </div>
                        <div className="text-[10px] uppercase tracking-[2px] text-muted">
                          Registrada {new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(appointment.createdAt))}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="border border-dashed border-gold/20 bg-dark-secondary p-12 text-center">
                  <div className="w-14 h-14 rounded-full border border-gold/20 bg-gold/5 mx-auto mb-5 flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-gold" />
                  </div>
                  <h4 className="text-2xl mb-3">No hay citas para mostrar</h4>
                  <p className="text-muted text-sm max-w-md mx-auto leading-relaxed">
                    Cuando alguien confirme una reserva desde la pagina principal, aparecera aqui automaticamente.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Booking Form Section */}
      <section id="booking" className="py-32 px-6">
        <div className="max-w-[720px] mx-auto">
          <div className="text-center mb-16">
            <div className="text-[9px] uppercase tracking-[5px] text-gold mb-4">Reserva tu turno</div>
            <h2 className="text-5xl leading-tight mb-2">Agenda tu <em>cita.</em></h2>
            <p className="text-muted text-xs uppercase tracking-[2px]">Guadalajara, Jalisco</p>
          </div>

          <div className="bg-dark-secondary border border-gold/20 p-10 md:p-14 relative overflow-hidden">
            <AnimatePresence mode="wait">
              {!bookingSuccess ? (
                <motion.form 
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onSubmit={handleBooking}
                  className="space-y-8"
                >
                  <div className="grid md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-[3px] text-gold block">Nombre completo</label>
                      <input 
                        type="text" 
                        required
                        placeholder="Juan Perez"
                        value={form.name}
                        onChange={e => setForm({...form, name: e.target.value})}
                        className="w-full bg-dark-tertiary border border-gold/10 focus:border-gold outline-none px-4 py-3.5 text-xs text-cream/90 transition-all placeholder:text-muted/30"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-[3px] text-gold block">WhatsApp</label>
                      <input 
                        type="tel" 
                        required
                        placeholder="+52 33 0000 0000"
                        value={form.phone}
                        onChange={e => setForm({...form, phone: e.target.value})}
                        className="w-full bg-dark-tertiary border border-gold/10 focus:border-gold outline-none px-4 py-3.5 text-xs text-cream/90 transition-all placeholder:text-muted/30"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-[3px] text-gold block">Barbero</label>
                      <select 
                        value={selectedBarber}
                        onChange={e => setSelectedBarber(e.target.value)}
                        className="w-full bg-dark-tertiary border border-gold/10 focus:border-gold outline-none px-4 py-3.5 text-xs text-cream/90 transition-all"
                      >
                        <option value="">— Cualquiera —</option>
                        {AVAILABLE_BARBERS.map(b => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-[3px] text-gold block">Servicio principal</label>
                      <select 
                        required
                        value={selectedService}
                        onChange={e => setSelectedService(e.target.value)}
                        className="w-full bg-dark-tertiary border border-gold/10 focus:border-gold outline-none px-4 py-3.5 text-xs text-cream/90 transition-all"
                      >
                        <option value="">— Selecciona uno —</option>
                        {SERVICES.map(s => (
                          <option key={s.id} value={s.id}>{s.name} · ${s.price}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-[3px] text-gold block">Fecha</label>
                      <div className="relative">
                        <input 
                          type="date" 
                          required
                          value={form.date}
                          onChange={e => setForm({...form, date: e.target.value})}
                          min={new Date().toISOString().split('T')[0]}
                          className="w-full bg-dark-tertiary border border-gold/10 focus:border-gold outline-none px-4 py-3.5 text-xs text-cream/90 transition-all"
                        />
                        <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gold/30 pointer-events-none" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-[3px] text-gold block">Hora</label>
                      <div className="relative">
                        <select 
                          required
                          value={form.time}
                          onChange={e => setForm({...form, time: e.target.value})}
                          className="w-full bg-dark-tertiary border border-gold/10 focus:border-gold outline-none px-4 py-3.5 text-xs text-cream/90 appearance-none pr-12 transition-all"
                        >
                          <option value="">— Selecciona —</option>
                          {['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM'].map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                        <Clock className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gold/30 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  <div className="pt-6">
                    <div className="bg-dark/50 border border-gold/10 p-6 mb-8">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] uppercase tracking-[2px] text-muted">Subtotal</span>
                        <span className="text-sm font-semibold">${totalPrice}</span>
                      </div>
                      <div className="text-[8px] uppercase tracking-[1px] text-muted">Abonas directamente en barbería</div>
                    </div>

                    <button 
                      type="submit"
                      disabled={isSubmittingBooking}
                      className="w-full bg-gold text-dark py-5 text-[11px] tracking-[5px] uppercase font-bold hover:bg-gold-light transition-all active:scale-[0.98] flex items-center justify-center gap-3 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {isSubmittingBooking ? 'Guardando...' : 'Confirmar Cita'} <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.form>
              ) : (
                <motion.div 
                  key="success"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-10"
                >
                  <div className="w-16 h-16 bg-gold/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-gold/40">
                    <Check className="w-8 h-8 text-gold" />
                  </div>
                  <h3 className="text-2xl font-serif tracking-[3px] italic text-gold mb-4">¡Cita Confirmada!</h3>
                  <p className="text-muted text-sm max-w-xs mx-auto leading-relaxed mb-10 tracking-wider">
                    Gracias {form.name.split(' ')[0]}. Recibirás un mensaje de WhatsApp en menos de 2 minutos para confirmar.
                  </p>
                  <button 
                    onClick={() => {
                      setBookingSuccess(false);
                      setForm({ name: '', phone: '', date: '', time: '' });
                      setSelectedAddons([]);
                      setSelectedService('');
                      setSelectedBarber('');
                    }}
                    className="text-gold text-[9px] uppercase tracking-[4px] underline underline-offset-4 hover:text-gold-light transition-colors"
                  >
                    Hacer otra reserva
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
            
            {/* Background design */}
            <div className="absolute -bottom-20 -right-20 w-64 h-64 border border-gold/5 rounded-full pointer-events-none" />
          </div>
        </div>
      </section>

      {/* Location Section */}
      <section id="ubicacion" className="py-32 px-6 bg-dark-secondary/10 relative overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-[1fr_400px] gap-20 items-start">
            <div>
              <div className="text-[9px] uppercase tracking-[5px] text-gold mb-4">Visítanos</div>
              <h2 className="text-5xl leading-tight mb-16">Nuestra <em>ubicación.</em></h2>
              
              <div className="space-y-12">
                <div>
                  <div className="text-[8px] uppercase tracking-[4px] text-gold mb-3">Dirección</div>
                  <div className="text-lg font-serif">Av. del Ferrocarril 114<br />El RocÃ­o, 46620 Ameca, Jal.</div>
                </div>
                
                <div className="h-px w-full bg-gold/10" />

                <div>
                  <div className="text-[8px] uppercase tracking-[4px] text-gold mb-3">Horario</div>
                  <div className="text-sm font-sans tracking-wide leading-relaxed">
                    Lun – Vie · 9:00 AM – 8:00 PM<br />
                    Sábado · 9:00 AM – 6:00 PM<br />
                    Domingo · 10:00 AM – 3:00 PM
                  </div>
                </div>

                <div className="h-px w-full bg-gold/10" />

                <div>
                  <div className="text-[8px] uppercase tracking-[4px] text-gold mb-3">Contacto</div>
                  <div className="flex flex-col gap-4 mt-6">
                    <a href="tel:+523300000000" className="flex items-center gap-3 text-sm text-cream hover:text-gold transition-colors">
                      <Phone className="w-4 h-4" /> +52 33 0000 0000
                    </a>
                    <a href="#" className="flex items-center gap-3 text-sm text-cream hover:text-gold transition-colors">
                      <Instagram className="w-4 h-4" /> @barberstudio_bulls
                    </a>
                  </div>
                </div>
                
                <button 
                  onClick={() => window.open('https://maps.google.com/?q=Av.+del+Ferrocarril+114,+El+Rocio,+46620+Ameca,+Jal.','_blank')}
                  className="bg-gold text-dark px-10 py-3.5 text-[10px] tracking-[3px] uppercase font-bold hover:bg-gold-light transition-all flex items-center gap-2"
                >
                  Abrir en Google Maps <MapPin className="w-3 h-3" />
                </button>
              </div>
            </div>

            <motion.div 
              whileHover={{ scale: 1.02 }}
              className="relative aspect-square md:aspect-auto md:h-[600px] w-full bg-dark-tertiary border border-gold/20 shadow-2xl group cursor-pointer overflow-hidden"
              onClick={() => window.open('https://maps.google.com/?q=Av.+del+Ferrocarril+114,+El+Rocio,+46620+Ameca,+Jal.','_blank')}
            >
              <div className="absolute inset-0 map-pattern opacity-40 group-hover:scale-110 transition-transform duration-1000" />
              <div className="absolute inset-0 flex flex-col items-center justify-center p-10 text-center">
                <div className="w-12 h-12 bg-gold/10 border border-gold/30 flex items-center justify-center mb-6">
                  <MapPin className="w-6 h-6 text-gold animate-bounce" />
                </div>
                <BrandLogo className="h-16 w-auto mb-3" />
                <p className="text-[10px] uppercase tracking-[3px] text-gold">Toca para abrir en Maps</p>
              </div>
              {/* Stylized grid overlay */}
              <div className="absolute inset-0 pointer-events-none border border-white/5" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-dark border-t border-gold/15 py-20 px-6">
        <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
          <BrandLogo className="h-24 w-auto mb-10" />
          
          <ul className="flex flex-wrap justify-center gap-8 md:gap-16 mb-16">
            {['Barberos', 'Servicios', 'Add-ons', 'Reseñas', 'Ubicación'].map((item) => (
              <li key={item}>
                <button 
                  onClick={() => scrollTo(item.toLowerCase().replace('-', ''))}
                  className="text-[9px] uppercase tracking-[4px] text-muted hover:text-gold transition-colors"
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>

          <div className="w-full h-px bg-gold/5 mb-10" />

          <div className="flex items-center gap-8 text-muted/40 mb-6">
            <Coffee className="w-4 h-4" />
            <Scissors className="w-4 h-4" />
            <User className="w-4 h-4" />
          </div>

          <p className="text-[9px] text-muted/30 uppercase tracking-[3px]">
            © 2026 Bulls Barber · Arte · Precisión · Estilo · Guadalajara
          </p>
        </div>
      </footer>
    </div>
  );
}
