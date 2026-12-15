import { useState } from 'react';
import { BedDouble, Building2, Layers, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useAdminData } from '../../contexts/AdminDataContext';
import { supabase } from '../../lib/supabase';
import { IMAGE_PRESETS, formatMoney, slugify } from '../../lib/format';
import { AMENITY_ICON_OPTIONS, AmenityIcon } from '../../components/AmenityIcon';
import {
  ConfirmDialog,
  HOUSEKEEPING_META,
  HousekeepingBadge,
  Modal,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
  useToast,
} from '../../components/ui';
import type { Amenity, HousekeepingStatus, PhysicalRoom, Property, RoomType } from '../../lib/types';

export function AdminRoomsPage() {
  const { settings, properties, roomTypes, roomTypeAmenityIds, rooms, amenities, refresh } = useAdminData();
  const { toast } = useToast();
  const sym = settings.currency_symbol;

  const [tab, setTab] = useState<'types' | 'rooms' | 'properties' | 'amenities'>('types');
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [delInfo, setDelInfo] = useState<{ table: string; id: string; label: string } | null>(null);

  // --- ROOM TYPE MODAL ---
  const [rtOpen, setRtOpen] = useState(false);
  const [rtEditing, setRtEditing] = useState<RoomType | null>(null);
  const [rtForm, setRtForm] = useState({
    property_id: '',
    name: '',
    category: 'Deluxe',
    description: '',
    base_price: 8500,
    max_adults: 2,
    max_children: 1,
    bed_type: 'King Bed',
    size_sqft: 440,
    image_url: IMAGE_PRESETS[2].url,
    is_active: true,
    amenityIds: [] as string[],
  });

  // --- PHYSICAL ROOM MODAL ---
  const [rmOpen, setRmOpen] = useState(false);
  const [rmEditing, setRmEditing] = useState<PhysicalRoom | null>(null);
  const [rmForm, setRmForm] = useState({
    property_id: '',
    room_type_id: '',
    room_number: '',
    floor: 1,
    housekeeping_status: 'clean' as HousekeepingStatus,
    notes: '',
    bulkCount: 1,
  });

  // --- PROPERTY MODAL ---
  const [prOpen, setPrOpen] = useState(false);
  const [prEditing, setPrEditing] = useState<Property | null>(null);
  const [prForm, setPrForm] = useState({
    name: '',
    property_type: 'Boutique Hotel',
    city: '',
    state: '',
    address: '',
    phone: '',
    email: '',
    check_in_time: '14:00',
    check_out_time: '11:00',
    rating: 4.8,
    description: '',
    image_url: IMAGE_PRESETS[5].url,
    is_active: true,
  });

  // --- AMENITY MODAL ---
  const [amOpen, setAmOpen] = useState(false);
  const [amEditing, setAmEditing] = useState<Amenity | null>(null);
  const [amForm, setAmForm] = useState({ name: '', icon: 'wifi', category: 'Comfort' });

  // Openers
  const openRtModal = (rt?: RoomType) => {
    setRtEditing(rt || null);
    setRtForm({
      property_id: rt?.property_id || properties[0]?.id || '',
      name: rt?.name || '',
      category: rt?.category || 'Deluxe',
      description: rt?.description || '',
      base_price: rt?.base_price ?? 8500,
      max_adults: rt?.max_adults ?? 2,
      max_children: rt?.max_children ?? 1,
      bed_type: rt?.bed_type || 'King Bed',
      size_sqft: rt?.size_sqft ?? 440,
      image_url: rt?.image_url || IMAGE_PRESETS[0].url,
      is_active: rt?.is_active ?? true,
      amenityIds: rt ? roomTypeAmenityIds[rt.id] || [] : [],
    });
    setRtOpen(true);
  };

  const openRmModal = (rm?: PhysicalRoom) => {
    setRmEditing(rm || null);
    const defaultProp = rm?.property_id || properties[0]?.id || '';
    const defaultRt = rm?.room_type_id || roomTypes.find((r) => r.property_id === defaultProp)?.id || roomTypes[0]?.id || '';
    setRmForm({
      property_id: defaultProp,
      room_type_id: defaultRt,
      room_number: rm?.room_number || '',
      floor: rm?.floor ?? 1,
      housekeeping_status: rm?.housekeeping_status || 'clean',
      notes: rm?.notes || '',
      bulkCount: 1,
    });
    setRmOpen(true);
  };

  const openPrModal = (p?: Property) => {
    setPrEditing(p || null);
    setPrForm({
      name: p?.name || '',
      property_type: p?.property_type || 'Boutique Hotel',
      city: p?.city || '',
      state: p?.state || '',
      address: p?.address || '',
      phone: p?.phone || '',
      email: p?.email || '',
      check_in_time: p?.check_in_time || '14:00',
      check_out_time: p?.check_out_time || '11:00',
      rating: p?.rating ?? 4.8,
      description: p?.description || '',
      image_url: p?.image_url || IMAGE_PRESETS[5].url,
      is_active: p?.is_active ?? true,
    });
    setPrOpen(true);
  };

  const openAmModal = (a?: Amenity) => {
    setAmEditing(a || null);
    setAmForm({ name: a?.name || '', icon: a?.icon || 'sparkles', category: a?.category || 'Comfort' });
    setAmOpen(true);
  };

  // Savers
  const saveRoomType = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        property_id: rtForm.property_id,
        name: rtForm.name.trim(),
        slug: rtEditing ? rtEditing.slug : `${slugify(rtForm.name)}-${Math.floor(Math.random() * 900 + 100)}`,
        category: rtForm.category,
        description: rtForm.description.trim(),
        base_price: Number(rtForm.base_price),
        max_adults: Number(rtForm.max_adults),
        max_children: Number(rtForm.max_children),
        bed_type: rtForm.bed_type.trim(),
        size_sqft: Number(rtForm.size_sqft),
        image_url: rtForm.image_url,
        gallery_urls: rtEditing
          ? Array.from(new Set([rtForm.image_url, ...(rtEditing.gallery_urls || [])]))
          : [rtForm.image_url],
        is_active: rtForm.is_active,
      };
      let rtId = rtEditing?.id;
      if (rtEditing) {
        const { error } = await supabase.from('room_types').update(payload).eq('id', rtEditing.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('room_types').insert(payload).select('id').single();
        if (error) throw error;
        rtId = data.id;
      }
      if (rtId) {
        await supabase.from('room_type_amenities').delete().eq('room_type_id', rtId);
        if (rtForm.amenityIds.length > 0) {
          await supabase.from('room_type_amenities').insert(
            rtForm.amenityIds.map((aid) => ({ room_type_id: rtId!, amenity_id: aid }))
          );
        }
      }
      toast(rtEditing ? 'Room type updated.' : 'Room type created!', 'success');
      setRtOpen(false);
      await refresh();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const savePhysicalRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (rmEditing) {
        const { error } = await supabase
          .from('rooms')
          .update({
            property_id: rmForm.property_id,
            room_type_id: rmForm.room_type_id,
            room_number: rmForm.room_number.trim(),
            floor: Number(rmForm.floor),
            housekeeping_status: rmForm.housekeeping_status,
            notes: rmForm.notes.trim(),
          })
          .eq('id', rmEditing.id);
        if (error) throw error;
        toast('Room updated.', 'success');
      } else if (rmForm.bulkCount > 1 && /^\d+$/.test(rmForm.room_number.trim())) {
        const startNum = parseInt(rmForm.room_number.trim(), 10);
        const batch = Array.from({ length: rmForm.bulkCount }, (_, idx) => ({
          property_id: rmForm.property_id,
          room_type_id: rmForm.room_type_id,
          room_number: String(startNum + idx),
          floor: Number(rmForm.floor),
          housekeeping_status: rmForm.housekeeping_status,
          notes: rmForm.notes.trim(),
        }));
        const { error } = await supabase.from('rooms').insert(batch);
        if (error) throw error;
        toast(`Added ${rmForm.bulkCount} rooms (${startNum}–${startNum + rmForm.bulkCount - 1}).`, 'success');
      } else {
        const { error } = await supabase.from('rooms').insert({
          property_id: rmForm.property_id,
          room_type_id: rmForm.room_type_id,
          room_number: rmForm.room_number.trim(),
          floor: Number(rmForm.floor),
          housekeeping_status: rmForm.housekeeping_status,
          notes: rmForm.notes.trim(),
        });
        if (error) throw error;
        toast(`Room ${rmForm.room_number} added!`, 'success');
      }
      setRmOpen(false);
      await refresh();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Unable to save room', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (prEditing) {
        const { error } = await supabase.from('properties').update(prForm).eq('id', prEditing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('properties').insert(prForm);
        if (error) throw error;
      }
      toast(prEditing ? 'Property updated.' : 'Property created!', 'success');
      setPrOpen(false);
      await refresh();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveAmenity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (amEditing) {
        const { error } = await supabase.from('amenities').update(amForm).eq('id', amEditing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('amenities').insert(amForm);
        if (error) throw error;
      }
      toast(amEditing ? 'Amenity updated.' : 'Amenity added!', 'success');
      setAmOpen(false);
      await refresh();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!delInfo) return;
    setSaving(true);
    const { error } = await supabase.from(delInfo.table).delete().eq('id', delInfo.id);
    setSaving(false);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast(`Deleted ${delInfo.label}.`, 'info');
    setDelInfo(null);
    await refresh();
  };

  const updateRoomStatusInline = async (rm: PhysicalRoom, status: HousekeepingStatus) => {
    const { error } = await supabase.from('rooms').update({ housekeeping_status: status }).eq('id', rm.id);
    if (error) toast(error.message, 'error');
    else {
      toast(`Room ${rm.room_number} → ${HOUSEKEEPING_META[status].label}`, 'info');
      await refresh();
    }
  };

  const propName = (id: string) => properties.find((p) => p.id === id)?.name || '—';
  const rtName = (id: string) => roomTypes.find((r) => r.id === id)?.name || '—';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6B3F]">Inventory</p>
          <h1 className="font-display text-3xl font-normal text-[#181614] mt-1">Rooms & Properties</h1>
        </div>
        <button
          onClick={() => {
            if (tab === 'types') openRtModal();
            else if (tab === 'rooms') openRmModal();
            else if (tab === 'properties') openPrModal();
            else openAmModal();
          }}
          className={btnPrimaryCls}
        >
          <Plus className="w-4 h-4" />
          {tab === 'types' ? 'Add Room Type' : tab === 'rooms' ? 'Add Room(s)' : tab === 'properties' ? 'Add Property' : 'Add Amenity'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E6E0D6] pb-3">
        {[
          { id: 'types', label: `Room Types (${roomTypes.length})`, icon: BedDouble },
          { id: 'rooms', label: `Physical Rooms (${rooms.length})`, icon: Layers },
          { id: 'properties', label: `Properties (${properties.length})`, icon: Building2 },
          { id: 'amenities', label: `Amenities (${amenities.length})`, icon: Sparkles },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id as typeof tab)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              tab === id ? 'bg-[#181614] text-white' : 'text-[#5C564E] hover:bg-[#F3EFE9]'
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* TAB 1: ROOM TYPES */}
      {tab === 'types' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {roomTypes.map((rt) => {
            const count = rooms.filter((r) => r.room_type_id === rt.id).length;
            return (
              <div key={rt.id} className="rounded-2xl border border-[#E6E0D6] bg-white overflow-hidden flex flex-col">
                <div className="relative aspect-[16/10] bg-[#F3EFE9]">
                  <img src={rt.image_url} alt={rt.name} className="w-full h-full object-cover" />
                  <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-medium text-[#181614]">
                    {rt.category}
                  </span>
                  {!rt.is_active && (
                    <span className="absolute top-3 right-3 rounded-full bg-rose-600 text-white px-2.5 py-0.5 text-[10px] font-medium">
                      Hidden
                    </span>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-[11px] text-[#8C847A]">{propName(rt.property_id)}</p>
                    <h3 className="font-display text-xl text-[#181614] mt-0.5">{rt.name}</h3>
                    <div className="flex flex-wrap gap-2 text-xs text-[#5C564E] mt-2">
                      <span>{rt.bed_type}</span>·<span>{rt.size_sqft} sq ft</span>·<span>{count} physical room{count !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#F0EAE0]">
                    <div className="font-semibold tabular-nums text-[#181614]">
                      {formatMoney(rt.base_price, sym)}<span className="text-[11px] font-normal text-[#8C847A]"> / night</span>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => openRtModal(rt)} className="p-2 rounded-lg text-[#5C564E] hover:bg-[#F3EFE9] cursor-pointer" title="Edit">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDelInfo({ table: 'room_types', id: rt.id, label: rt.name })}
                        className="p-2 rounded-lg text-[#8C847A] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: PHYSICAL ROOMS */}
      {tab === 'rooms' && (
        <div className="rounded-2xl border border-[#E6E0D6] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-[#8C847A] bg-[#FAF8F5] border-b border-[#E6E0D6]">
                  <th className="py-3 px-5 font-medium">Room #</th>
                  <th className="py-3 px-4 font-medium">Property</th>
                  <th className="py-3 px-4 font-medium">Room Type</th>
                  <th className="py-3 px-4 font-medium">Floor</th>
                  <th className="py-3 px-4 font-medium">Housekeeping</th>
                  <th className="py-3 px-4 font-medium">Notes</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAE0]">
                {rooms.map((rm) => (
                  <tr key={rm.id} className="hover:bg-[#FAF8F5]/60">
                    <td className="py-3 px-5 font-semibold text-[#181614]">{rm.room_number}</td>
                    <td className="py-3 px-4 text-[#5C564E]">{propName(rm.property_id)}</td>
                    <td className="py-3 px-4 text-[#5C564E]">{rtName(rm.room_type_id)}</td>
                    <td className="py-3 px-4 text-[#5C564E] tabular-nums">{rm.floor}</td>
                    <td className="py-3 px-4">
                      <select
                        value={rm.housekeeping_status}
                        onChange={(e) => updateRoomStatusInline(rm, e.target.value as HousekeepingStatus)}
                        className="rounded-full border border-[#E6E0D6] bg-[#FAF8F5] px-2.5 py-1 text-xs font-medium text-[#181614] cursor-pointer"
                      >
                        <option value="clean">Clean</option>
                        <option value="occupied">Occupied</option>
                        <option value="dirty">Needs Cleaning</option>
                        <option value="maintenance">Maintenance</option>
                      </select>
                      <span className="ml-2 hidden xl:inline-flex"><HousekeepingBadge status={rm.housekeeping_status} /></span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#8C847A] max-w-[180px] truncate">{rm.notes || '—'}</td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button onClick={() => openRmModal(rm)} className="p-1.5 rounded-lg text-[#5C564E] hover:bg-[#F3EFE9] cursor-pointer">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDelInfo({ table: 'rooms', id: rm.id, label: `Room ${rm.room_number}` })}
                        className="p-1.5 rounded-lg text-[#8C847A] hover:bg-rose-50 hover:text-rose-600 cursor-pointer ml-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PROPERTIES */}
      {tab === 'properties' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {properties.map((p) => (
            <div key={p.id} className="rounded-2xl border border-[#E6E0D6] bg-white overflow-hidden">
              <div className="aspect-[16/9] bg-[#F3EFE9]">
                <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
              </div>
              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#9A6B3F] font-semibold">
                      {p.property_type} · {p.city}
                    </span>
                    <h3 className="font-display text-2xl text-[#181614]">{p.name}</h3>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openPrModal(p)} className="p-2 rounded-lg text-[#5C564E] hover:bg-[#F3EFE9] cursor-pointer">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDelInfo({ table: 'properties', id: p.id, label: p.name })}
                      className="p-2 rounded-lg text-[#8C847A] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-[#5C564E] leading-relaxed">{p.description}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#8C847A] pt-2 border-t border-[#F0EAE0]">
                  <span>{p.phone}</span>
                  <span>{p.email}</span>
                  <span>In {p.check_in_time} / Out {p.check_out_time}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: AMENITIES */}
      {tab === 'amenities' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {amenities.map((a) => (
            <div key={a.id} className="rounded-xl border border-[#E6E0D6] bg-white px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#F3EFE9] text-[#9A6B3F] flex items-center justify-center shrink-0">
                  <AmenityIcon name={a.icon} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#181614] truncate">{a.name}</div>
                  <div className="text-[11px] text-[#8C847A]">{a.category}</div>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => openAmModal(a)} className="p-1.5 rounded-lg text-[#5C564E] hover:bg-[#F3EFE9] cursor-pointer">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setDelInfo({ table: 'amenities', id: a.id, label: a.name })}
                  className="p-1.5 rounded-lg text-[#8C847A] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: ROOM TYPE */}
      <Modal open={rtOpen} onClose={() => setRtOpen(false)} title={rtEditing ? 'Edit Room Type' : 'Add Room Type'} maxWidth="max-w-2xl">
        <form onSubmit={saveRoomType} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Property</label>
              <select required value={rtForm.property_id} onChange={(e) => setRtForm({ ...rtForm, property_id: e.target.value })} className={inputCls}>
                {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Room Type Name *</label>
              <input required value={rtForm.name} onChange={(e) => setRtForm({ ...rtForm, name: e.target.value })} placeholder="e.g. Penthouse Suite" className={inputCls} />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>Category</label>
              <select value={rtForm.category} onChange={(e) => setRtForm({ ...rtForm, category: e.target.value })} className={inputCls}>
                <option>Suite</option><option>Deluxe</option><option>Villa</option><option>Family</option><option>Twin</option><option>Standard</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Price / Night ({sym})</label>
              <input type="number" required min={0} value={rtForm.base_price} onChange={(e) => setRtForm({ ...rtForm, base_price: Number(e.target.value) })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Max Adults</label>
              <input type="number" required min={1} value={rtForm.max_adults} onChange={(e) => setRtForm({ ...rtForm, max_adults: Number(e.target.value) })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Max Children</label>
              <input type="number" required min={0} value={rtForm.max_children} onChange={(e) => setRtForm({ ...rtForm, max_children: Number(e.target.value) })} className={inputCls} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Bed Type</label>
              <input value={rtForm.bed_type} onChange={(e) => setRtForm({ ...rtForm, bed_type: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Size (sq ft)</label>
              <input type="number" min={0} value={rtForm.size_sqft} onChange={(e) => setRtForm({ ...rtForm, size_sqft: Number(e.target.value) })} className={inputCls} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Cover Image Preset (or custom URL)</label>
            <div className="grid grid-cols-4 gap-2 mb-2">
              {IMAGE_PRESETS.slice(0, 4).map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setRtForm({ ...rtForm, image_url: preset.url })}
                  className={`rounded-lg overflow-hidden border-2 aspect-[16/10] cursor-pointer ${
                    rtForm.image_url === preset.url ? 'border-[#9A6B3F]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
            <input value={rtForm.image_url} onChange={(e) => setRtForm({ ...rtForm, image_url: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <textarea rows={2} value={rtForm.description} onChange={(e) => setRtForm({ ...rtForm, description: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Included Amenities</label>
            <div className="flex flex-wrap gap-2">
              {amenities.map((a) => {
                const checked = rtForm.amenityIds.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() =>
                      setRtForm((f) => ({
                        ...f,
                        amenityIds: checked ? f.amenityIds.filter((x) => x !== a.id) : [...f.amenityIds, a.id],
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs border cursor-pointer transition-colors ${
                      checked ? 'bg-[#181614] text-white border-[#181614]' : 'bg-white text-[#5C564E] border-[#E6E0D6] hover:bg-[#F3EFE9]'
                    }`}
                  >
                    <AmenityIcon name={a.icon} className="w-3 h-3" /> {a.name}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-[#181614] cursor-pointer">
            <input
              type="checkbox"
              checked={rtForm.is_active}
              onChange={(e) => setRtForm({ ...rtForm, is_active: e.target.checked })}
              className="rounded border-[#D4CBBD]"
            />
            Visible on Guest Booking Website
          </label>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setRtOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? 'Saving…' : 'Save Room Type'}</button>
          </div>
        </form>
      </Modal>

      {/* MODAL: PHYSICAL ROOM */}
      <Modal open={rmOpen} onClose={() => setRmOpen(false)} title={rmEditing ? 'Edit Room' : 'Add Physical Room(s)'} subtitle={rmEditing ? undefined : 'Tip: enter a starting number like 201 and quantity 5 to batch create 201–205.'}>
        <form onSubmit={savePhysicalRoom} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Property</label>
              <select
                required
                value={rmForm.property_id}
                onChange={(e) => {
                  const pid = e.target.value;
                  const firstRt = roomTypes.find((r) => r.property_id === pid);
                  setRmForm({ ...rmForm, property_id: pid, room_type_id: firstRt?.id || '' });
                }}
                className={inputCls}
              >
                {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Room Type</label>
              <select required value={rmForm.room_type_id} onChange={(e) => setRmForm({ ...rmForm, room_type_id: e.target.value })} className={inputCls}>
                {roomTypes.filter((r) => !rmForm.property_id || r.property_id === rmForm.property_id).map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Room Number *</label>
              <input required value={rmForm.room_number} onChange={(e) => setRmForm({ ...rmForm, room_number: e.target.value })} placeholder="201" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Floor</label>
              <input type="number" value={rmForm.floor} onChange={(e) => setRmForm({ ...rmForm, floor: Number(e.target.value) })} className={inputCls} />
            </div>
            {!rmEditing && (
              <div>
                <label className={labelCls}>How many?</label>
                <input type="number" min={1} max={20} value={rmForm.bulkCount} onChange={(e) => setRmForm({ ...rmForm, bulkCount: Number(e.target.value) })} className={inputCls} />
              </div>
            )}
          </div>
          <div>
            <label className={labelCls}>Housekeeping Status</label>
            <select value={rmForm.housekeeping_status} onChange={(e) => setRmForm({ ...rmForm, housekeeping_status: e.target.value as HousekeepingStatus })} className={inputCls}>
              <option value="clean">Clean & Ready</option>
              <option value="occupied">Occupied</option>
              <option value="dirty">Needs Cleaning</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Notes</label>
            <input value={rmForm.notes} onChange={(e) => setRmForm({ ...rmForm, notes: e.target.value })} placeholder="Optional view or maintenance note" className={inputCls} />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setRmOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? 'Saving…' : 'Save Room'}</button>
          </div>
        </form>
      </Modal>

      {/* MODAL: PROPERTY */}
      <Modal open={prOpen} onClose={() => setPrOpen(false)} title={prEditing ? 'Edit Property' : 'Add Property'} maxWidth="max-w-2xl">
        <form onSubmit={saveProperty} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Property Name *</label>
              <input required value={prForm.name} onChange={(e) => setPrForm({ ...prForm, name: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Type</label>
              <select value={prForm.property_type} onChange={(e) => setPrForm({ ...prForm, property_type: e.target.value })} className={inputCls}>
                <option>Boutique Hotel</option><option>Resort</option><option>Heritage Villa</option><option>City Hotel</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><label className={labelCls}>City *</label><input required value={prForm.city} onChange={(e) => setPrForm({ ...prForm, city: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>State</label><input value={prForm.state} onChange={(e) => setPrForm({ ...prForm, state: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Rating</label><input type="number" step="0.1" min="0" max="5" value={prForm.rating} onChange={(e) => setPrForm({ ...prForm, rating: Number(e.target.value) })} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>Address</label><input value={prForm.address} onChange={(e) => setPrForm({ ...prForm, address: e.target.value })} className={inputCls} /></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>Phone</label><input value={prForm.phone} onChange={(e) => setPrForm({ ...prForm, phone: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Email</label><input type="email" value={prForm.email} onChange={(e) => setPrForm({ ...prForm, email: e.target.value })} className={inputCls} /></div>
          </div>
          <div>
            <label className={labelCls}>Image URL</label>
            <input value={prForm.image_url} onChange={(e) => setPrForm({ ...prForm, image_url: e.target.value })} className={inputCls} />
          </div>
          <div><label className={labelCls}>Description</label><textarea rows={2} value={prForm.description} onChange={(e) => setPrForm({ ...prForm, description: e.target.value })} className={inputCls} /></div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setPrOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? 'Saving…' : 'Save Property'}</button>
          </div>
        </form>
      </Modal>

      {/* MODAL: AMENITY */}
      <Modal open={amOpen} onClose={() => setAmOpen(false)} title={amEditing ? 'Edit Amenity' : 'Add Amenity'} maxWidth="max-w-md">
        <form onSubmit={saveAmenity} className="space-y-4">
          <div>
            <label className={labelCls}>Amenity Name *</label>
            <input required value={amForm.name} onChange={(e) => setAmForm({ ...amForm, name: e.target.value })} placeholder="e.g. Rooftop Lounge" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Category</label>
            <select value={amForm.category} onChange={(e) => setAmForm({ ...amForm, category: e.target.value })} className={inputCls}>
              <option>Comfort</option><option>Wellness</option><option>Dining</option><option>Business</option><option>Essentials</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Icon</label>
            <div className="grid grid-cols-5 gap-2">
              {AMENITY_ICON_OPTIONS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAmForm({ ...amForm, icon: key })}
                  className={`h-10 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                    amForm.icon === key ? 'bg-[#181614] text-white border-[#181614]' : 'bg-white text-[#5C564E] border-[#E6E0D6] hover:bg-[#F3EFE9]'
                  }`}
                >
                  <AmenityIcon name={key} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setAmOpen(false)} className={btnSecondaryCls}>Cancel</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>{saving ? 'Saving…' : 'Save Amenity'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(delInfo)}
        onClose={() => setDelInfo(null)}
        onConfirm={confirmDelete}
        title={`Delete ${delInfo?.label}?`}
        message="This action cannot be undone. Dependent records may be affected."
        busy={saving}
      />
    </div>
  );
}
