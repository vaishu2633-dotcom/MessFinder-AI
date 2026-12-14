import React, { useMemo, useState } from 'react';
import {
  Store,
  MapPin,
  FileCheck2,
  Utensils,
  IndianRupee,
  Eye,
  CheckCircle2,
  AlertCircle,
  Upload,
  Plus,
  Trash2,
  Edit3,
  Save,
  Send,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Navigation,
  Clock,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import type {
  Menu,
  Mess,
  OwnerApplication,
  OwnerVerificationDocument,
} from '../../types/database';

interface OwnerOnboardingWizardProps {
  userId: string;
  userEmail: string;
  application: OwnerApplication | null;
  existingMess: Mess | null;
  initialMenus: Menu[];
  initialDocs: OwnerVerificationDocument[];
  onSaved: () => Promise<void> | void;
}

interface MenuDraftItem {
  id?: string;
  foodName: string;
  category: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks';
  description: string;
  price: string;
  vegNonVeg: 'veg' | 'non-veg' | 'both';
  availableDays: string[];
  imageUrl: string;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DYPCOE_LAT = 18.64496;
const DYPCOE_LNG = 73.75824;
const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const STEPS = [
  { id: 1, title: 'Basic Info', icon: Store },
  { id: 2, title: 'Location', icon: MapPin },
  { id: 3, title: 'Licence & Docs', icon: FileCheck2 },
  { id: 4, title: 'Food Menu', icon: Utensils },
  { id: 5, title: 'Pricing & Dining', icon: IndianRupee },
  { id: 6, title: 'Preview & Submit', icon: Eye },
] as const;

function parseExistingMenus(menus: Menu[]): MenuDraftItem[] {
  return menus.map((m) => ({
    id: m.id,
    foodName: m.food_name || (Array.isArray(m.menu_items) ? m.menu_items[0] : '') || 'Daily Meal',
    category:
      m.meal_type === 'Breakfast' ||
      m.meal_type === 'Lunch' ||
      m.meal_type === 'Dinner' ||
      m.meal_type === 'Snacks'
        ? m.meal_type
        : 'Lunch',
    description:
      m.description ||
      (Array.isArray(m.menu_items) && m.menu_items.length > 1 ? m.menu_items.slice(1).join(', ') : ''),
    price: typeof m.price === 'number' ? String(m.price) : '',
    vegNonVeg:
      m.veg_nonveg === 'non-veg' || m.veg_nonveg === 'both' ? m.veg_nonveg : 'veg',
    availableDays:
      Array.isArray(m.available_days) && m.available_days.length > 0
        ? m.available_days
        : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    imageUrl: m.image_url || '',
  }));
}

export const OwnerOnboardingWizard: React.FC<OwnerOnboardingWizardProps> = ({
  userId,
  userEmail,
  application,
  existingMess,
  initialMenus,
  initialDocs,
  onSaved,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Step 1: Basic Mess Information
  const [messName, setMessName] = useState(existingMess?.name || application?.mess_name || '');
  const [ownerName, setOwnerName] = useState(application?.owner_name || '');
  const [contactPhone, setContactPhone] = useState(existingMess?.phone || application?.phone || '');
  const [contactEmail, setContactEmail] = useState(
    existingMess?.email || application?.email || userEmail
  );
  const [address, setAddress] = useState(existingMess?.address || '');
  const [campusArea, setCampusArea] = useState(application?.campus_area || 'Akurdi');
  const [description, setDescription] = useState(existingMess?.description || '');

  // Step 2: Location Details
  const [latitude, setLatitude] = useState(
    typeof existingMess?.latitude === 'number' ? String(existingMess.latitude) : ''
  );
  const [longitude, setLongitude] = useState(
    typeof existingMess?.longitude === 'number' ? String(existingMess.longitude) : ''
  );
  const [nearbyLandmark, setNearbyLandmark] = useState(existingMess?.nearby_landmark || '');

  // Step 3: Licence & Verification Documents
  const [documents, setDocuments] = useState<OwnerVerificationDocument[]>(initialDocs);
  const [docType, setDocType] = useState<'fssai_licence' | 'business_verification' | 'other'>(
    'fssai_licence'
  );
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  // Step 4: Food & Menu Details
  const [menuItems, setMenuItems] = useState<MenuDraftItem[]>(() => parseExistingMenus(initialMenus));
  const [editingMenuIdx, setEditingMenuIdx] = useState<number | null>(null);
  const [itemFoodName, setItemFoodName] = useState('');
  const [itemCategory, setItemCategory] = useState<'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks'>('Lunch');
  const [itemDescription, setItemDescription] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemVegNonVeg, setItemVegNonVeg] = useState<'veg' | 'non-veg' | 'both'>('veg');
  const [itemDays, setItemDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  const [itemImageUrl, setItemImageUrl] = useState('');

  // Step 5: Pricing & Dining Information
  const [monthlyPrice, setMonthlyPrice] = useState(
    typeof existingMess?.monthly_price === 'number' ? String(existingMess.monthly_price) : ''
  );
  const [perMealPrice, setPerMealPrice] = useState(
    typeof existingMess?.per_meal_price === 'number' ? String(existingMess.per_meal_price) : ''
  );
  const [vegNonVeg, setVegNonVeg] = useState(existingMess?.veg_nonveg || 'veg');
  const [cuisine, setCuisine] = useState(existingMess?.cuisine || 'Maharashtrian, North Indian');
  const [spiceLevel, setSpiceLevel] = useState(existingMess?.spice_level || 'medium');
  const [mealAvailability, setMealAvailability] = useState(
    existingMess?.meal_availability || 'Lunch & Dinner'
  );
  const [openingHours, setOpeningHours] = useState(
    typeof existingMess?.opening_hours === 'string'
      ? existingMess.opening_hours
      : existingMess?.opening_hours
      ? JSON.stringify(existingMess.opening_hours)
      : '11:30 AM – 2:30 PM, 7:30 PM – 10:00 PM'
  );
  const [serviceType, setServiceType] = useState(existingMess?.service_type || 'Dine-in & Tiffin');
  const [hygieneInfo, setHygieneInfo] = useState(
    typeof existingMess?.hygiene_score === 'number'
      ? `Recorded score: ${existingMess.hygiene_score}/10 (admin verified)`
      : ''
  );

  // Completion indicators
  const coordValidation = useMemo(() => {
    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    const valid =
      latitude.trim() !== '' &&
      longitude.trim() !== '' &&
      !Number.isNaN(latNum) &&
      !Number.isNaN(lngNum) &&
      latNum >= -90 &&
      latNum <= 90 &&
      lngNum >= -180 &&
      lngNum <= 180;
    return { valid, latNum, lngNum };
  }, [latitude, longitude]);

  const progress = useMemo(() => {
    const basicDone =
      messName.trim().length >= 2 &&
      ownerName.trim().length >= 2 &&
      contactPhone.trim().length >= 7 &&
      address.trim().length >= 4;
    const locationDone = coordValidation.valid && address.trim().length >= 4;
    const docsVerified = documents.some((d) => d.verification_status === 'verified');
    const docsUploaded = documents.length > 0;
    const menuDone = menuItems.length > 0;
    const pricingDone =
      Boolean(vegNonVeg) &&
      Boolean(cuisine.trim()) &&
      (Number(monthlyPrice) > 0 || Number(perMealPrice) > 0);
    const isPublished =
      existingMess?.status === 'active' && existingMess?.verification_status === 'verified';
    const isPendingReview = existingMess?.status === 'pending_review';

    return {
      basicDone,
      locationDone,
      docsUploaded,
      docsVerified,
      menuDone,
      pricingDone,
      isPublished,
      isPendingReview,
    };
  }, [
    messName,
    ownerName,
    contactPhone,
    address,
    coordValidation.valid,
    documents,
    menuItems.length,
    vegNonVeg,
    cuisine,
    monthlyPrice,
    perMealPrice,
    existingMess?.status,
    existingMess?.verification_status,
  ]);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width; // 0..1
    const relY = (e.clientY - rect.top) / rect.height; // 0..1
    // Map +/-0.015 deg around DYPCOE Akurdi
    const pickedLng = DYPCOE_LNG + (relX - 0.5) * 0.03;
    const pickedLat = DYPCOE_LAT + (0.5 - relY) * 0.024;
    setLatitude(pickedLat.toFixed(5));
    setLongitude(pickedLng.toFixed(5));
  };

  const upsertMessRecord = async (targetStatus: 'draft' | 'pending_review'): Promise<Mess | null> => {
    if (!isSupabaseConfigured) {
      setFeedback({ type: 'error', text: 'Supabase is not configured.' });
      return null;
    }

    if (!messName.trim()) {
      setFeedback({ type: 'error', text: 'Please enter your Mess Name in Step 1 first.' });
      setCurrentStep(1);
      return null;
    }

    if (latitude.trim() || longitude.trim()) {
      if (!coordValidation.valid) {
        setFeedback({
          type: 'error',
          text: 'Latitude must be between -90 and 90, and Longitude between -180 and 180.',
        });
        setCurrentStep(2);
        return null;
      }
    }

    const descriptionWithHygiene =
      hygieneInfo.trim() && !description.includes(hygieneInfo.trim())
        ? `${description.trim()}${description.trim() ? '\n\n' : ''}Hygiene Notes: ${hygieneInfo.trim()}`
        : description.trim();

    // Preserve verified status if Admin already verified & published this mess
    const alreadyVerified = existingMess?.verification_status === 'verified';
    const effectiveStatus = alreadyVerified && targetStatus === 'pending_review'
      ? 'active'
      : targetStatus;

    const messPayload: Record<string, unknown> = {
      owner_id: userId,
      name: messName.trim(),
      description: descriptionWithHygiene || null,
      address: address.trim() || campusArea.trim() || null,
      nearby_landmark: nearbyLandmark.trim() || null,
      latitude: coordValidation.valid ? coordValidation.latNum : null,
      longitude: coordValidation.valid ? coordValidation.lngNum : null,
      phone: contactPhone.trim() || null,
      email: contactEmail.trim() || null,
      monthly_price: monthlyPrice ? Number(monthlyPrice) : null,
      per_meal_price: perMealPrice ? Number(perMealPrice) : null,
      veg_nonveg: vegNonVeg || null,
      cuisine: cuisine.trim() || null,
      spice_level: spiceLevel || null,
      meal_availability: mealAvailability.trim() || null,
      opening_hours: openingHours.trim() || null,
      service_type: serviceType.trim() || null,
      status: effectiveStatus,
      verification_status: alreadyVerified ? 'verified' : 'pending',
      data_source: 'owner_onboarding',
      updated_at: new Date().toISOString(),
    };

    let savedMess: Mess | null = null;

    if (existingMess?.id) {
      const { data, error } = await (supabase.from('messes') as any)
        .update(messPayload)
        .eq('id', existingMess.id)
        .select('*')
        .maybeSingle();

      if (error) {
        setFeedback({ type: 'error', text: `Failed saving mess profile: ${error.message}` });
        return null;
      }
      savedMess = data as Mess;
    } else {
      const { data, error } = await (supabase.from('messes') as any)
        .insert(messPayload)
        .select('*')
        .maybeSingle();

      if (error) {
        setFeedback({ type: 'error', text: `Failed creating mess profile: ${error.message}` });
        return null;
      }
      savedMess = data as Mess;
    }

    // Sync menus to public.menus
    if (savedMess?.id) {
      await supabase.from('menus').delete().eq('mess_id', savedMess.id);
      if (menuItems.length > 0) {
        const menuRows = menuItems.map((item) => ({
          mess_id: savedMess!.id,
          meal_type: item.category,
          food_name: item.foodName.trim(),
          description: item.description.trim() || null,
          menu_items: item.description.trim()
            ? [item.foodName.trim(), item.description.trim()]
            : [item.foodName.trim()],
          price: item.price ? Number(item.price) : null,
          veg_nonveg: item.vegNonVeg,
          available_days: item.availableDays,
          image_url: item.imageUrl.trim() || null,
          is_available: true,
        }));

        const { error: menuErr } = await (supabase.from('menus') as any).insert(menuRows);
        if (menuErr) {
          setFeedback({
            type: 'error',
            text: `Mess saved, but saving menu items failed: ${menuErr.message}`,
          });
          return savedMess;
        }
      }
    }

    return savedMess;
  };

  const handleUploadDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFeedback(null);

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setFeedback({
        type: 'error',
        text: 'Unsupported file type. Upload a PDF, JPG, or PNG document only.',
      });
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFeedback({
        type: 'error',
        text: 'Document is larger than 5 MB. Please upload a file under 5 MB.',
      });
      return;
    }

    setIsUploadingDoc(true);

    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${userId}/${Date.now()}_${sanitizedName}`;

    const { error: uploadErr } = await supabase.storage
      .from('owner-documents')
      .upload(storagePath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      setIsUploadingDoc(false);
      setFeedback({
        type: 'error',
        text: `Private storage upload failed: ${uploadErr.message}. Verify 20261214_owner_workflow_and_admin_rls.sql is applied.`,
      });
      return;
    }

    const { data: docRow, error: dbErr } = await (supabase.from('owner_verification_documents') as any)
      .insert({
        owner_id: userId,
        mess_id: existingMess?.id || null,
        document_type: docType,
        file_name: file.name,
        file_path: storagePath,
        mime_type: file.type,
        file_size_bytes: file.size,
        verification_status: 'pending',
      })
      .select('*')
      .maybeSingle();

    setIsUploadingDoc(false);

    if (dbErr) {
      setFeedback({
        type: 'error',
        text: `File uploaded, but metadata insert failed: ${dbErr.message}`,
      });
      return;
    }

    if (docRow) {
      setDocuments((prev) => [docRow as OwnerVerificationDocument, ...prev]);
    }
    setFeedback({
      type: 'success',
      text: `Document "${file.name}" uploaded securely (Pending Admin Verification).`,
    });
  };

  const handleOpenOwnDoc = async (doc: OwnerVerificationDocument) => {
    const { data, error } = await supabase.storage
      .from('owner-documents')
      .createSignedUrl(doc.file_path, 60);

    if (error || !data?.signedUrl) {
      setFeedback({ type: 'error', text: `Unable to open private document: ${error?.message || 'error'}` });
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDeleteOwnDoc = async (doc: OwnerVerificationDocument) => {
    if (doc.verification_status !== 'pending') return;
    await supabase.storage.from('owner-documents').remove([doc.file_path]);
    const { error } = await supabase.from('owner_verification_documents').delete().eq('id', doc.id);
    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }
    setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
  };

  const resetMenuEditor = () => {
    setEditingMenuIdx(null);
    setItemFoodName('');
    setItemCategory('Lunch');
    setItemDescription('');
    setItemPrice('');
    setItemVegNonVeg('veg');
    setItemDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    setItemImageUrl('');
  };

  const handleAddOrUpdateMenuItem = () => {
    if (!itemFoodName.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a Food Name for the menu item.' });
      return;
    }
    const draft: MenuDraftItem = {
      id: editingMenuIdx !== null ? menuItems[editingMenuIdx]?.id : undefined,
      foodName: itemFoodName.trim(),
      category: itemCategory,
      description: itemDescription.trim(),
      price: itemPrice.trim(),
      vegNonVeg: itemVegNonVeg,
      availableDays: itemDays.length > 0 ? itemDays : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      imageUrl: itemImageUrl.trim(),
    };

    if (editingMenuIdx !== null) {
      setMenuItems((prev) => prev.map((it, i) => (i === editingMenuIdx ? draft : it)));
    } else {
      setMenuItems((prev) => [...prev, draft]);
    }
    setFeedback(null);
    resetMenuEditor();
  };

  const handleEditMenuItem = (idx: number) => {
    const target = menuItems[idx];
    setEditingMenuIdx(idx);
    setItemFoodName(target.foodName);
    setItemCategory(target.category);
    setItemDescription(target.description);
    setItemPrice(target.price);
    setItemVegNonVeg(target.vegNonVeg);
    setItemDays(target.availableDays);
    setItemImageUrl(target.imageUrl);
  };

  const handleSaveMenuToDb = async () => {
    setIsSaving(true);
    setFeedback(null);
    const saved = await upsertMessRecord(
      existingMess?.status === 'pending_review' ? 'pending_review' : 'draft'
    );
    setIsSaving(false);
    if (saved) {
      setFeedback({
        type: 'success',
        text: `Saved ${menuItems.length} menu item(s) to Supabase public.menus.`,
      });
      await onSaved();
    }
  };

  const handleFinalAction = async (targetStatus: 'draft' | 'pending_review') => {
    if (targetStatus === 'pending_review') {
      if (!progress.basicDone) {
        setFeedback({ type: 'error', text: 'Complete Basic Mess Information (Step 1) before submitting.' });
        setCurrentStep(1);
        return;
      }
      if (!progress.locationDone) {
        setFeedback({ type: 'error', text: 'Provide valid Latitude & Longitude coordinates (Step 2) before submitting.' });
        setCurrentStep(2);
        return;
      }
      if (!progress.pricingDone) {
        setFeedback({ type: 'error', text: 'Enter Pricing & Food Type details (Step 5) before submitting.' });
        setCurrentStep(5);
        return;
      }
    }

    setIsSaving(true);
    setFeedback(null);
    const saved = await upsertMessRecord(targetStatus);
    setIsSaving(false);

    if (saved) {
      // Link any pending verification docs without mess_id to this saved mess
      if (documents.some((d) => !d.mess_id)) {
        await (supabase.from('owner_verification_documents') as any)
          .update({ mess_id: saved.id })
          .eq('owner_id', userId)
          .is('mess_id', null);
      }

      setFeedback({
        type: 'success',
        text:
          targetStatus === 'pending_review'
            ? saved.verification_status === 'verified'
              ? 'Published mess changes saved to database!'
              : 'Your completed mess profile has been submitted for Admin review! It will appear publicly once an Admin verifies it.'
            : 'Mess onboarding draft saved to database.',
      });
      await onSaved();
    }
  };

  return (
    <div className="space-y-6">
      {/* 6-Step Progress Bar */}
      <Card className="border-slate-200 p-4 sm:p-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {STEPS.map((step) => {
            const Icon = step.icon;
            const active = currentStep === step.id;
            const completed =
              (step.id === 1 && progress.basicDone) ||
              (step.id === 2 && progress.locationDone) ||
              (step.id === 3 && progress.docsUploaded) ||
              (step.id === 4 && progress.menuDone) ||
              (step.id === 5 && progress.pricingDone) ||
              (step.id === 6 && progress.isPublished);

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setCurrentStep(step.id)}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                    : completed
                    ? 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div
                  className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-blue-600 text-white'
                      : completed
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {completed && !active ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Step {step.id}</p>
                  <p className="text-xs font-bold text-slate-900 truncate">{step.title}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs sm:text-sm flex items-start gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Step Content Card */}
      <Card className="border-slate-200 shadow-subtle">
        {/* STEP 1: BASIC INFO */}
        {currentStep === 1 && (
          <>
            <CardHeader>
              <CardTitle className="text-lg">Step 1: Basic Mess Information</CardTitle>
              <CardDescription>
                Enter your primary dining hall contact and profile details.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Mess Name *" required value={messName} onChange={(e) => setMessName(e.target.value)} />
                <Input label="Owner Name *" required value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Contact Number *" type="tel" required value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
                <Input label="Email *" type="email" required value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Full Address *" required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, building, Akurdi, Pune" />
                <Input label="Campus Area" value={campusArea} onChange={(e) => setCampusArea(e.target.value)} placeholder="Akurdi / Nigdi" />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe home-style meals, specialties, dining capacity, tiffin service..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </CardContent>
          </>
        )}

        {/* STEP 2: LOCATION */}
        {currentStep === 2 && (
          <>
            <CardHeader>
              <CardTitle className="text-lg">Step 2: Location &amp; Campus Map Pin</CardTitle>
              <CardDescription>
                Enter exact GPS coordinates or click anywhere on the campus area grid around D.Y. Patil Akurdi to place your pin.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Full Address" value={address} onChange={(e) => setAddress(e.target.value)} />
                <Input label="Nearby Landmark" value={nearbyLandmark} onChange={(e) => setNearbyLandmark(e.target.value)} placeholder="e.g. Near Akurdi Railway Station" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Latitude (-90 to 90) *"
                  placeholder="18.64496"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                />
                <Input
                  label="Longitude (-180 to 180) *"
                  placeholder="73.75824"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                />
              </div>

              {/* Interactive Campus Grid Picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="font-semibold">Click on the map grid to set coordinates near DYPCOE Akurdi:</span>
                  {coordValidation.valid && (
                    <Badge variant="green" size="sm">
                      Pinned: {coordValidation.latNum.toFixed(5)}, {coordValidation.lngNum.toFixed(5)}
                    </Badge>
                  )}
                </div>
                <div
                  onClick={handleMapClick}
                  className="relative h-64 rounded-2xl border border-slate-300 bg-gradient-to-br from-slate-100 via-blue-50/60 to-slate-200 cursor-crosshair overflow-hidden select-none"
                >
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)] bg-[size:2.5rem_2.5rem] opacity-60" />
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
                    <div className="h-9 w-9 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg">
                      <Navigation className="h-4 w-4" />
                    </div>
                    <span className="mt-1 px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-bold">
                      DYPCOE Campus Center
                    </span>
                  </div>
                  {coordValidation.valid && (
                    <div
                      className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center pointer-events-none"
                      style={{
                        left: `${Math.min(95, Math.max(5, ((coordValidation.lngNum - DYPCOE_LNG) / 0.03 + 0.5) * 100))}%`,
                        top: `${Math.min(95, Math.max(5, (0.5 - (coordValidation.latNum - DYPCOE_LAT) / 0.024) * 100))}%`,
                      }}
                    >
                      <div className="h-8 w-8 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg ring-4 ring-rose-500/20">
                        <MapPin className="h-4 w-4" />
                      </div>
                      <span className="mt-0.5 px-2 py-0.5 rounded bg-rose-700 text-white text-[10px] font-bold whitespace-nowrap">
                        {messName || 'Your Mess'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </>
        )}

        {/* STEP 3: LICENCE & VERIFICATION DOCUMENTS */}
        {currentStep === 3 && (
          <>
            <CardHeader>
              <CardTitle className="text-lg">Step 3: Licence &amp; Verification Documents</CardTitle>
              <CardDescription>
                Upload your FSSAI licence or business verification certificate (PDF, JPG, PNG • max 5 MB). Files are stored privately and reviewed only by Admins.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-700">Document Type</label>
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value as typeof docType)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="fssai_licence">FSSAI Registration / Licence</option>
                      <option value="business_verification">Shop Act / Business Verification</option>
                      <option value="other">Other Verification Document</option>
                    </select>
                  </div>

                  <div>
                    <label className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer transition-colors shadow-xs">
                      <Upload className="h-4 w-4" />
                      <span>{isUploadingDoc ? 'Uploading Securely...' : 'Choose PDF / JPG / PNG'}</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        disabled={isUploadingDoc}
                        onChange={handleUploadDocument}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {documents.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                  No documents uploaded yet. Upload your FSSAI or business document so Administrators can verify your mess.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{doc.file_name}</span>
                          <Badge
                            variant={
                              doc.verification_status === 'verified'
                                ? 'green'
                                : doc.verification_status === 'rejected'
                                ? 'red'
                                : 'yellow'
                            }
                            size="sm"
                          >
                            {doc.verification_status === 'pending'
                              ? 'Pending Verification'
                              : doc.verification_status}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {doc.document_type} • {(doc.file_size_bytes / 1024).toFixed(1)} KB
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenOwnDoc(doc)}
                          rightIcon={<ExternalLink className="h-3 w-3" />}
                        >
                          View
                        </Button>
                        {doc.verification_status === 'pending' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-rose-600 hover:bg-rose-50"
                            onClick={() => handleDeleteOwnDoc(doc)}
                            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </>
        )}

        {/* STEP 4: FOOD & MENU DETAILS */}
        {currentStep === 4 && (
          <>
            <CardHeader>
              <CardTitle className="text-lg">Step 4: Food &amp; Menu Items</CardTitle>
              <CardDescription>
                Add items served at your mess and save them to the menus table.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  {editingMenuIdx !== null ? 'Edit Menu Item' : 'Add Menu Item'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Food Name *"
                    placeholder="e.g. Special Veg Thali"
                    value={itemFoodName}
                    onChange={(e) => setItemFoodName(e.target.value)}
                  />
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-700">Category</label>
                    <select
                      value={itemCategory}
                      onChange={(e) => setItemCategory(e.target.value as typeof itemCategory)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="Breakfast">Breakfast</option>
                      <option value="Lunch">Lunch</option>
                      <option value="Dinner">Dinner</option>
                      <option value="Snacks">Snacks</option>
                    </select>
                  </div>
                  <Input
                    label="Price (₹)"
                    type="number"
                    placeholder="80"
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Description"
                    placeholder="3 chapatis, 2 sabzi, dal, rice, sweet"
                    value={itemDescription}
                    onChange={(e) => setItemDescription(e.target.value)}
                  />
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-slate-700">Veg / Non-Veg</label>
                    <select
                      value={itemVegNonVeg}
                      onChange={(e) => setItemVegNonVeg(e.target.value as typeof itemVegNonVeg)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="veg">Pure Veg</option>
                      <option value="non-veg">Non-Veg</option>
                      <option value="both">Both</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">Available Days</label>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAYS.map((day) => {
                        const checked = itemDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() =>
                              setItemDays((prev) =>
                                prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                              checked
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white text-slate-600 border-slate-200'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <Input
                    label="Food Image URL (Optional)"
                    placeholder="https://..."
                    value={itemImageUrl}
                    onChange={(e) => setItemImageUrl(e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddOrUpdateMenuItem}
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                  >
                    {editingMenuIdx !== null ? 'Update Item' : 'Add to Menu'}
                  </Button>
                  {editingMenuIdx !== null && (
                    <Button type="button" size="sm" variant="ghost" onClick={resetMenuEditor}>
                      Cancel Edit
                    </Button>
                  )}
                </div>
              </div>

              {menuItems.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-200 rounded-xl">
                  No menu items added yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {menuItems.map((it, idx) => (
                    <div
                      key={`${it.foodName}-${idx}`}
                      className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{it.foodName}</span>
                          <Badge variant="blue" size="sm">{it.category}</Badge>
                          <Badge variant={it.vegNonVeg === 'veg' ? 'green' : 'yellow'} size="sm">
                            {it.vegNonVeg}
                          </Badge>
                          {it.price && <span className="font-bold text-slate-800">₹{it.price}</span>}
                        </div>
                        {it.description && <p className="text-slate-600">{it.description}</p>}
                        <p className="text-[11px] text-slate-400">Days: {it.availableDays.join(', ')}</p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => handleEditMenuItem(idx)} leftIcon={<Edit3 className="h-3 w-3" />}>
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-rose-600 hover:bg-rose-50"
                          onClick={() => setMenuItems((prev) => prev.filter((_, i) => i !== idx))}
                          leftIcon={<Trash2 className="h-3 w-3" />}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                  <div className="flex justify-end pt-2">
                    <Button size="sm" variant="secondary" isLoading={isSaving} onClick={handleSaveMenuToDb} leftIcon={<Save className="h-3.5 w-3.5" />}>
                      Save Menu to Database
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </>
        )}

        {/* STEP 5: PRICING & DINING INFO */}
        {currentStep === 5 && (
          <>
            <CardHeader>
              <CardTitle className="text-lg">Step 5: Pricing &amp; Dining Information</CardTitle>
              <CardDescription>
                Specify transparent monthly / per-meal pricing, food type, cuisine, and timings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <Input
                  label="Monthly Price (₹)"
                  type="number"
                  placeholder="3000"
                  value={monthlyPrice}
                  onChange={(e) => setMonthlyPrice(e.target.value)}
                />
                <Input
                  label="Per Meal Price (₹)"
                  type="number"
                  placeholder="85"
                  value={perMealPrice}
                  onChange={(e) => setPerMealPrice(e.target.value)}
                />
                <Input
                  label="Service Type"
                  placeholder="Dine-in & Tiffin"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">Food Type *</label>
                  <select
                    value={vegNonVeg}
                    onChange={(e) => setVegNonVeg(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="veg">Pure Veg</option>
                    <option value="both">Veg &amp; Non-Veg</option>
                    <option value="non-veg">Non-Veg</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">Spice Level</label>
                  <select
                    value={spiceLevel}
                    onChange={(e) => setSpiceLevel(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="mild">Mild</option>
                    <option value="medium">Medium</option>
                    <option value="spicy">Spicy</option>
                  </select>
                </div>

                <Input
                  label="Meal Availability"
                  placeholder="Breakfast, Lunch & Dinner"
                  value={mealAvailability}
                  onChange={(e) => setMealAvailability(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Cuisine *"
                  placeholder="Maharashtrian, North Indian"
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                />
                <Input
                  label="Opening Hours"
                  placeholder="11:30 AM – 2:30 PM, 7:30 PM – 10:00 PM"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  leftIcon={<Clock className="h-4 w-4" />}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">
                  Hygiene &amp; Kitchen Information (Optional)
                </label>
                <textarea
                  rows={2}
                  value={hygieneInfo}
                  onChange={(e) => setHygieneInfo(e.target.value)}
                  placeholder="Describe kitchen cleanliness, RO water, fresh cooking practices..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </CardContent>
          </>
        )}

        {/* STEP 6: PREVIEW & SUBMIT */}
        {currentStep === 6 && (
          <>
            <CardHeader>
              <CardTitle className="text-lg">Step 6: Onboarding Summary, Preview &amp; Submit</CardTitle>
              <CardDescription>
                Review your completion checklist and preview before submitting your profile for Administrator verification.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Completion Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {[
                  { label: 'Basic Information', status: progress.basicDone ? 'Completed' : 'Incomplete', ok: progress.basicDone },
                  { label: 'Location', status: progress.locationDone ? 'Completed' : 'Incomplete', ok: progress.locationDone },
                  {
                    label: 'Licence Documents',
                    status: progress.docsVerified
                      ? 'Verified'
                      : progress.docsUploaded
                      ? 'Uploaded / Pending Verification'
                      : 'Not Uploaded',
                    ok: progress.docsUploaded,
                  },
                  { label: 'Food Menu', status: progress.menuDone ? `Completed (${menuItems.length} items)` : 'No items yet', ok: progress.menuDone },
                  { label: 'Pricing & Dining', status: progress.pricingDone ? 'Completed' : 'Incomplete', ok: progress.pricingDone },
                  {
                    label: 'Final Submission',
                    status: progress.isPublished
                      ? 'Verified & Live'
                      : progress.isPendingReview
                      ? 'Pending Admin Review'
                      : 'Draft (Not Submitted)',
                    ok: progress.isPublished || progress.isPendingReview,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`p-3.5 rounded-xl border flex items-center justify-between ${
                      item.ok ? 'bg-emerald-50/50 border-emerald-200' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <span className="font-semibold text-slate-800">{item.label}</span>
                    <Badge variant={item.ok ? 'green' : 'yellow'} size="sm">
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>

              {/* Listing Preview Card */}
              <div className="p-5 sm:p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xl font-bold text-slate-900">{messName || 'Untitled Mess'}</h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {address || campusArea || 'Address not set'}
                      {nearbyLandmark ? ` • Near ${nearbyLandmark}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="green" size="sm">{vegNonVeg || 'Not set'}</Badge>
                    {monthlyPrice && <Badge variant="blue" size="sm">₹{monthlyPrice}/month</Badge>}
                    {perMealPrice && <Badge variant="slate" size="sm">₹{perMealPrice}/meal</Badge>}
                  </div>
                </div>

                {description && <p className="text-sm text-slate-700 leading-relaxed">{description}</p>}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600">
                  <div><strong>Cuisine:</strong> {cuisine || 'Not set'}</div>
                  <div><strong>Spice Level:</strong> {spiceLevel || 'Not set'}</div>
                  <div><strong>Service:</strong> {serviceType || 'Not set'}</div>
                  <div><strong>Hours:</strong> {openingHours || 'Not set'}</div>
                  <div><strong>Phone:</strong> {contactPhone || 'Not set'}</div>
                  <div><strong>Menu Items:</strong> {menuItems.length} item(s)</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  isLoading={isSaving}
                  onClick={() => handleFinalAction('draft')}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  Save Draft
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  isLoading={isSaving}
                  onClick={() => handleFinalAction('pending_review')}
                  leftIcon={<Send className="h-4 w-4" />}
                >
                  {existingMess?.verification_status === 'verified'
                    ? 'Update Published Listing'
                    : 'Submit Profile for Admin Review'}
                </Button>
              </div>
            </CardContent>
          </>
        )}

        {/* Step Footer Controls */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentStep === 1}
            onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
            leftIcon={<ChevronLeft className="h-4 w-4" />}
          >
            Previous
          </Button>
          <span className="text-xs font-medium text-slate-500">
            Step {currentStep} of {STEPS.length}
          </span>
          {currentStep < STEPS.length ? (
            <Button
              type="button"
              size="sm"
              onClick={() => setCurrentStep((s) => Math.min(STEPS.length, s + 1))}
              rightIcon={<ChevronRight className="h-4 w-4" />}
            >
              Next Step
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              isLoading={isSaving}
              onClick={() => handleFinalAction('pending_review')}
            >
              Submit Profile
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};
