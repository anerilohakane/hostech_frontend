import React, { useEffect, useState } from 'react';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardContent,
  IonButton,
  IonBadge,
  IonModal,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonToast,
  IonButtons,
  IonItem,
  IonLabel,
  IonIcon,
  IonGrid,
  IonRow,
  IonCol,
} from '@ionic/react';
import { businessOutline, personOutline, peopleOutline, closeOutline, locationOutline } from 'ionicons/icons';
import { propertyService, roomService } from '../../services';
import { GoogleMapLocationPicker, GoogleMapPreviewCard } from '../../components/GoogleMapLocation';
import { isValidEmail, isValidPhone10, isValidPincode } from '../../utils/validation';
import { useHistory } from 'react-router-dom';

const AdminRooms: React.FC = () => {
  const history = useHistory();
  const [properties, setProperties] = useState<any[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<string>('');
  const [rooms, setRooms] = useState<any[]>([]);
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [propModalOpen, setPropModalOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [locationDraft, setLocationDraft] = useState({
    address: '',
    city: '',
    state: '',
    pincode: '',
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined,
    mapUrl: '',
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Property Form (Full property details & Admin credentials)
  const [propForm, setPropForm] = useState({
    name: '',
    pgType: 'Coliving',
    address: '',
    city: '',
    state: '',
    pincode: '',
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined,
    mapUrl: '',
    contactPerson: '',
    contactNumber: '',
    description: '',
    adminName: '',
    adminEmail: '',
    adminPhone: '',
    adminPassword: '',
  });

  // New Flexible Room Form
  const [roomForm, setRoomForm] = useState({
    roomNumber: '',
    floor: 1,
    roomType: 'AC',
    rentalType: 'Sharing',
    maxCapacity: 2,
    defaultRent: 8000,
  });

  const getSuggestedRent = (
    prop: any,
    rentalType: string,
    capacity: number,
    roomType: string
  ) => {
    if (!prop) return 8000;
    const rates = prop.sharingRates || {};
    let base = 8000;

    if (rentalType === 'Full Room (Single Tenant)') {
      base = rates.single || 12000;
    } else {
      const cap = Number(capacity) || 2;
      if (cap === 1) base = rates.single || 12000;
      else if (cap === 2) base = rates.double || 8000;
      else if (cap === 3) base = rates.triple || 6500;
      else if (cap >= 4) base = rates.four || 5000;
      else base = rates.double || 8000;
    }

    // Optional AC addon if non-AC is lower or base is standard
    return base;
  };

  const handleOpenRoomModal = () => {
    const currentProp = properties.find((p) => p._id === selectedProperty) || properties[0];
    const initialRent = getSuggestedRent(currentProp, 'Sharing', 2, 'AC');
    setRoomForm({
      roomNumber: '',
      floor: 1,
      roomType: 'AC',
      rentalType: 'Sharing',
      maxCapacity: 2,
      defaultRent: initialRent,
    });
    setRoomModalOpen(true);
  };

  const updateRoomFormWithAutoRent = (updates: Partial<typeof roomForm>) => {
    setRoomForm((prev) => {
      const next = { ...prev, ...updates };
      const currentProp = properties.find((p) => p._id === selectedProperty) || properties[0];
      const autoRent = getSuggestedRent(
        currentProp,
        next.rentalType,
        next.maxCapacity,
        next.roomType
      );
      // Automatically update defaultRent when plan or sharing capacity changes
      return {
        ...next,
        defaultRent: autoRent,
      };
    });
  };

  const loadProperties = async () => {
    try {
      const data = await propertyService.getAll();
      setProperties(data);
      if (data.length > 0 && !selectedProperty) {
        setSelectedProperty(data[0]._id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadRooms = async () => {
    if (!selectedProperty) return;
    try {
      const r = await roomService.getRooms(selectedProperty);
      setRooms(r);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadProperties();
  }, []);

  useEffect(() => {
    loadRooms();
  }, [selectedProperty]);

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (propForm.name.trim().length < 2) {
      setToastMessage('PG Property Name must be at least 2 characters.');
      return;
    }
    if (propForm.address.trim().length < 4 || propForm.city.trim().length < 2 || propForm.state.trim().length < 2) {
      setToastMessage('Please enter complete address, city, and state.');
      return;
    }
    if (!isValidPincode(propForm.pincode)) {
      setToastMessage('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    if (propForm.adminName.trim().length < 2) {
      setToastMessage('Admin full name must be at least 2 characters.');
      return;
    }
    if (!isValidEmail(propForm.adminEmail)) {
      setToastMessage('Please enter a valid Admin Login Email.');
      return;
    }
    if (!isValidPhone10(propForm.adminPhone)) {
      setToastMessage('Please enter a valid 10-digit Admin mobile number.');
      return;
    }
    if (propForm.adminPassword.trim().length < 6) {
      setToastMessage('Admin password must be at least 6 characters.');
      return;
    }
    try {
      const created = await propertyService.create(propForm);
      setToastMessage('PG Property created successfully!');
      setPropModalOpen(false);
      await loadProperties();
      setSelectedProperty(created._id);
    } catch (err: any) {
      setToastMessage(err.response?.data?.error || 'Failed to create PG property');
    }
  };

  const activeProperty = properties.find((p) => p._id === selectedProperty) || properties[0];

  const handleOpenLocationModal = () => {
    if (!activeProperty) return;
    setLocationDraft({
      address: activeProperty.address || '',
      city: activeProperty.city || '',
      state: activeProperty.state || '',
      pincode: activeProperty.pincode || '',
      latitude: activeProperty.latitude,
      longitude: activeProperty.longitude,
      mapUrl: activeProperty.mapUrl || '',
    });
    setLocationModalOpen(true);
  };

  const handleSavePropertyLocation = async () => {
    if (!activeProperty) return;
    if (locationDraft.address.trim().length < 4 || locationDraft.city.trim().length < 2) {
      setToastMessage('Please enter a valid address and city before saving.');
      return;
    }
    if (locationDraft.pincode && !isValidPincode(locationDraft.pincode)) {
      setToastMessage('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    try {
      await propertyService.update(activeProperty._id, locationDraft);
      setToastMessage('PG Google Maps location updated!');
      setLocationModalOpen(false);
      await loadProperties();
    } catch (err: any) {
      setToastMessage(err.response?.data?.error || 'Failed to update PG location');
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProperty) {
      setToastMessage('Please select or register a PG Property first.');
      return;
    }
    if (!roomForm.roomNumber?.trim()) {
      setToastMessage('Room Number is required.');
      return;
    }
    if (Number(roomForm.floor) < 0 || Number(roomForm.floor) > 50) {
      setToastMessage('Floor number must be between 0 and 50.');
      return;
    }
    if (roomForm.rentalType !== 'Full Room (Single Tenant)' && (Number(roomForm.maxCapacity) < 1 || Number(roomForm.maxCapacity) > 20)) {
      setToastMessage('Sharing capacity must be between 1 and 20.');
      return;
    }
    if (!(Number(roomForm.defaultRent) > 0)) {
      setToastMessage('Default monthly rent must be greater than ₹0.');
      return;
    }
    try {
      await roomService.createRoom({
        ...roomForm,
        propertyId: selectedProperty,
      });
      setToastMessage(`Room ${roomForm.roomNumber} created with custom rental configuration!`);
      setRoomModalOpen(false);
      await loadRooms();
    } catch (err: any) {
      setToastMessage(err.response?.data?.error || 'Failed to create room');
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Rooms & Allocations</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => setPropModalOpen(true)}>+ New PG</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding" style={{ '--background': '#f8fafc' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 200px', minWidth: 0 }}>
            <IonSelect
              value={selectedProperty}
              placeholder="Select Property"
              onIonChange={(e) => setSelectedProperty(e.detail.value)}
              style={{ background: '#ffffff', borderRadius: '12px', padding: '6px 12px', border: '1px solid #cbd5e1', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', width: '100%' }}
            >
              {properties.map((p) => (
                <IonSelectOption key={p._id} value={p._id}>
                  {p.name} ({p.city})
                </IonSelectOption>
              ))}
            </IonSelect>
          </div>

          <IonButton
            size="small"
            style={{
              '--background': '#c77e68',
              '--color': '#ffffff',
              fontWeight: 800,
              '--border-radius': '10px',
              whiteSpace: 'nowrap',
              height: '38px',
            }}
            onClick={handleOpenRoomModal}
          >
            + Add Room
          </IonButton>
        </div>

        <div style={{ marginBottom: '14px', fontSize: '13px', color: '#64748b', fontWeight: 600 }}>
          Total Rooms: <strong style={{ color: '#1e293b' }}>{rooms.length}</strong> (Flexible Single Tenant or Sharing)
        </div>

        {activeProperty && (
          <div style={{ marginBottom: '16px' }}>
            <GoogleMapPreviewCard
              name={activeProperty.name}
              address={activeProperty.address}
              city={activeProperty.city}
              state={activeProperty.state}
              pincode={activeProperty.pincode}
              latitude={activeProperty.latitude}
              longitude={activeProperty.longitude}
              mapUrl={activeProperty.mapUrl}
              height={150}
              showDirections={false}
              title={`${activeProperty.name} Location`}
              onEditLocation={handleOpenLocationModal}
            />
          </div>
        )}

        {rooms.map((r) => (
          <IonCard
            key={r._id}
            button
            onClick={() => history.push(`/admin/rooms/${r._id}`)}
            style={{
              margin: '0 0 16px 0',
              borderRadius: '20px',
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
            }}
          >
            <IonCardContent style={{ padding: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: '800', margin: 0, color: '#1e293b' }}>
                      Room {r.roomNumber}
                    </h3>
                    <IonBadge color={r.rentalType === 'Full Room (Single Tenant)' ? 'tertiary' : 'primary'}>
                      {r.rentalType}
                    </IonBadge>
                  </div>
                  <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
                    Floor {r.floor} • {r.roomType} • Base Reference: ₹{r.defaultRent?.toLocaleString('en-IN')}/mo
                  </p>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <span className={r.isFull ? 'badge-tag badge-overdue' : 'badge-tag badge-paid'}>
                    {r.isFull ? 'Occupied' : `${r.availableSlots} Available`}
                  </span>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                    {r.currentOccupants} / {r.rentalType === 'Full Room (Single Tenant)' ? 1 : r.maxCapacity} Tenants
                  </div>
                </div>
              </div>

              {/* Current Occupants list with custom rent */}
              <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '700', color: '#64748b' }}>
                    Occupants ({r.occupants?.length || 0})
                  </span>
                  <span style={{ fontSize: '12px', color: '#326d75', fontWeight: 800 }}>
                    View Room Details →
                  </span>
                </div>
                {r.occupants?.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {r.occupants.map((occ: any) => (
                      <div
                        key={occ._id}
                        onClick={(e) => {
                          e.stopPropagation();
                          history.push(`/admin/residents/${occ._id}`);
                        }}
                        style={{
                          padding: '8px 12px',
                          borderRadius: '10px',
                          border: '1px solid #bbf7d0',
                          background: '#f0fdf4',
                          fontSize: '13px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <div>
                          <strong style={{ color: '#1e293b' }}>{occ.fullName}</strong> ({occ.phone})
                        </div>
                        <div style={{ fontWeight: '700', color: '#16a34a' }}>
                          ₹{occ.monthlyRent?.toLocaleString('en-IN')}/mo
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic' }}>
                    No occupants yet. Ready to allocate for Full Room or Sharing.
                  </div>
                )}
              </div>
            </IonCardContent>
          </IonCard>
        ))}

        {/* Add Room Modal */}
        <IonModal isOpen={roomModalOpen} onDidDismiss={() => setRoomModalOpen(false)}>
          <IonHeader>
            <IonToolbar>
              <IonTitle>Add Flexible Room</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setRoomModalOpen(false)} style={{ color: '#ffffff', fontWeight: 800 }}>
                  <IonIcon icon={closeOutline} slot="start" style={{ fontSize: '20px' }} />
                  Cancel
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding" style={{ '--padding-bottom': 'calc(env(safe-area-inset-bottom, 24px) + 50px)' }}>
            <form onSubmit={handleCreateRoom} style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 24px) + 50px)' }}>
              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">Room Number *</IonLabel>
                <IonInput
                  required
                  value={roomForm.roomNumber}
                  placeholder="e.g. 101, 102, 201"
                  onIonChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.detail.value! })}
                />
              </IonItem>
              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">Floor Number</IonLabel>
                <IonInput
                  type="number"
                  value={roomForm.floor}
                  onIonChange={(e) => setRoomForm({ ...roomForm, floor: Number(e.detail.value!) })}
                />
              </IonItem>
              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">AC / Non-AC</IonLabel>
                <IonSelect
                  value={roomForm.roomType}
                  onIonChange={(e) => updateRoomFormWithAutoRent({ roomType: e.detail.value })}
                >
                  <IonSelectOption value="AC">AC</IonSelectOption>
                  <IonSelectOption value="Non-AC">Non-AC</IonSelectOption>
                </IonSelect>
              </IonItem>
              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">Rental Plan Type</IonLabel>
                <IonSelect
                  value={roomForm.rentalType}
                  onIonChange={(e) =>
                    updateRoomFormWithAutoRent({
                      rentalType: e.detail.value,
                      maxCapacity: e.detail.value === 'Full Room (Single Tenant)' ? 1 : 2,
                    })
                  }
                >
                  <IonSelectOption value="Full Room (Single Tenant)">
                    Full Room (Single Tenant - Entire Room)
                  </IonSelectOption>
                  <IonSelectOption value="Sharing">Sharing (Multiple Tenants)</IonSelectOption>
                </IonSelect>
              </IonItem>
              {roomForm.rentalType === 'Sharing' && (
                <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                  <IonLabel position="stacked">Maximum Sharing Capacity</IonLabel>
                  <IonSelect
                    value={roomForm.maxCapacity}
                    placeholder="Select sharing capacity"
                    onIonChange={(e) => updateRoomFormWithAutoRent({ maxCapacity: Number(e.detail.value) })}
                  >
                    <IonSelectOption value={1}>1-Sharing (Single)</IonSelectOption>
                    <IonSelectOption value={2}>2-Sharing (Double)</IonSelectOption>
                    <IonSelectOption value={3}>3-Sharing (Triple)</IonSelectOption>
                    <IonSelectOption value={4}>4-Sharing (Four)</IonSelectOption>
                  </IonSelect>
                </IonItem>
              )}
              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">Default / Reference Rent (INR)</IonLabel>
                <IonInput
                  type="number"
                  value={roomForm.defaultRent}
                  onIonChange={(e) => setRoomForm({ ...roomForm, defaultRent: Number(e.detail.value!) })}
                />
              </IonItem>
              <IonButton expand="block" type="submit" color="primary" style={{ marginTop: '20px', height: '48px' }}>
                Save Room
              </IonButton>
            </form>
          </IonContent>
        </IonModal>

        {/* Add PG Property Modal */}
        <IonModal isOpen={propModalOpen} onDidDismiss={() => setPropModalOpen(false)}>
          <IonHeader>
            <IonToolbar>
              <IonTitle>Register New PG Property</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setPropModalOpen(false)} style={{ color: '#ffffff', fontWeight: 800 }}>
                  <IonIcon icon={closeOutline} slot="start" style={{ fontSize: '20px' }} />
                  Cancel
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding" style={{ '--padding-bottom': 'calc(env(safe-area-inset-bottom, 24px) + 50px)' }}>
            <form onSubmit={handleCreateProperty} style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 24px) + 50px)' }}>
              {/* Section 1: Property Details */}
              <div style={{ marginBottom: '16px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#a3e635', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  STEP 1: PROPERTY INFORMATION
                </span>
              </div>

              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">PG Property Name *</IonLabel>
                <IonInput
                  required
                  placeholder="e.g. HostTech Silicon Living"
                  value={propForm.name}
                  onIonChange={(e) => setPropForm({ ...propForm, name: e.detail.value! })}
                />
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">PG Stay Type *</IonLabel>
                <IonSelect
                  value={propForm.pgType}
                  onIonChange={(e) => setPropForm({ ...propForm, pgType: e.detail.value })}
                >
                  <IonSelectOption value="Coliving">Coliving (Unisex / Mixed)</IonSelectOption>
                  <IonSelectOption value="Gents">Gents PG / Hostel</IonSelectOption>
                  <IonSelectOption value="Ladies">Ladies PG / Hostel</IonSelectOption>
                </IonSelect>
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">Full Address *</IonLabel>
                <IonInput
                  required
                  placeholder="Street, Landmark, Area"
                  value={propForm.address}
                  onIonChange={(e) => setPropForm({ ...propForm, address: e.detail.value! })}
                />
              </IonItem>

              <IonGrid style={{ padding: 0 }}>
                <IonRow>
                  <IonCol size="12" sizeSm="6">
                    <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                      <IonLabel position="stacked">City *</IonLabel>
                      <IonInput
                        required
                        placeholder="e.g. Pune"
                        value={propForm.city}
                        onIonChange={(e) => setPropForm({ ...propForm, city: e.detail.value || '' })}
                      />
                    </IonItem>
                  </IonCol>
                  <IonCol size="12" sizeSm="6">
                    <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                      <IonLabel position="stacked">Pincode *</IonLabel>
                      <IonInput
                        required
                        maxlength={6}
                        inputmode="numeric"
                        placeholder="e.g. 411041"
                        value={propForm.pincode}
                        onIonChange={(e) => setPropForm({ ...propForm, pincode: (e.detail.value || '').replace(/\D/g, '').slice(0, 6) })}
                      />
                    </IonItem>
                  </IonCol>
                </IonRow>
              </IonGrid>

              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">State *</IonLabel>
                <IonInput
                  required
                  placeholder="e.g. Maharashtra"
                  value={propForm.state}
                  onIonChange={(e) => setPropForm({ ...propForm, state: e.detail.value || '' })}
                />
              </IonItem>

              <GoogleMapLocationPicker
                compact
                propertyName={propForm.name}
                allowStateOverride={!propForm.state.trim()}
                value={{
                  address: propForm.address,
                  city: propForm.city,
                  state: propForm.state,
                  pincode: propForm.pincode,
                  latitude: propForm.latitude,
                  longitude: propForm.longitude,
                  mapUrl: propForm.mapUrl,
                }}
                onChange={(updates) => {
                  setPropForm((prev) => ({
                    ...prev,
                    ...(updates.address !== undefined ? { address: updates.address } : {}),
                    ...(updates.city !== undefined ? { city: updates.city } : {}),
                    ...(updates.state !== undefined ? { state: updates.state } : {}),
                    ...(updates.pincode !== undefined ? { pincode: updates.pincode } : {}),
                    ...(updates.latitude !== undefined ? { latitude: updates.latitude } : {}),
                    ...(updates.longitude !== undefined ? { longitude: updates.longitude } : {}),
                    ...(updates.mapUrl !== undefined ? { mapUrl: updates.mapUrl } : {}),
                  }));
                }}
              />

              {/* Section 2: Property Admin Credentials */}
              <div style={{ margin: '22px 0 12px 0', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '16px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  STEP 2: PROPERTY ADMIN LOGIN CREDENTIALS
                </span>
                <p style={{ fontSize: '12px', color: '#94a3b8', margin: '4px 0 0 0' }}>
                  This admin will be able to log in and manage this PG property, its rooms, residents & payments.
                </p>
              </div>

              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">Admin Full Name *</IonLabel>
                <IonInput
                  required
                  placeholder="e.g. Ramesh Kumar (Property Manager)"
                  value={propForm.adminName}
                  onIonChange={(e) =>
                    setPropForm({ ...propForm, adminName: e.detail.value!, contactPerson: e.detail.value! })
                  }
                />
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">Admin Login Email *</IonLabel>
                <IonInput
                  type="email"
                  required
                  placeholder="admin.property@hosttech.com"
                  value={propForm.adminEmail}
                  onIonChange={(e) => setPropForm({ ...propForm, adminEmail: e.detail.value! })}
                />
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">Admin Contact Phone / Mobile *</IonLabel>
                <IonInput
                  type="tel"
                  required
                  placeholder="10-digit mobile number"
                  value={propForm.adminPhone}
                  onIonChange={(e) =>
                    setPropForm({ ...propForm, adminPhone: e.detail.value!, contactNumber: e.detail.value! })
                  }
                />
              </IonItem>

              <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                <IonLabel position="stacked">Admin Login Password *</IonLabel>
                <IonInput
                  type="password"
                  required
                  placeholder="Set secure password (min 6 chars)"
                  value={propForm.adminPassword}
                  onIonChange={(e) => setPropForm({ ...propForm, adminPassword: e.detail.value! })}
                />
              </IonItem>

              <IonButton expand="block" type="submit" color="primary" style={{ marginTop: '24px', height: '50px', fontWeight: 800 }}>
                Register Property & Admin Account
              </IonButton>
            </form>
          </IonContent>
        </IonModal>

        {/* Update PG Location Modal */}
        <IonModal isOpen={locationModalOpen} onDidDismiss={() => setLocationModalOpen(false)}>
          <IonHeader>
            <IonToolbar>
              <IonTitle>Update Google Maps Location</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setLocationModalOpen(false)} style={{ color: '#ffffff', fontWeight: 800 }}>
                  <IonIcon icon={closeOutline} slot="start" />
                  Close
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding" style={{ '--padding-bottom': 'calc(env(safe-area-inset-bottom, 24px) + 40px)' }}>
            <GoogleMapLocationPicker
              propertyName={activeProperty?.name}
              value={locationDraft}
              onChange={(updates) => {
                setLocationDraft((prev) => ({
                  ...prev,
                  ...(updates.address ? { address: updates.address } : {}),
                  ...(updates.city ? { city: updates.city } : {}),
                  ...(updates.state ? { state: updates.state } : {}),
                  ...(updates.pincode ? { pincode: updates.pincode } : {}),
                  ...(updates.latitude !== undefined ? { latitude: updates.latitude } : {}),
                  ...(updates.longitude !== undefined ? { longitude: updates.longitude } : {}),
                  ...(updates.mapUrl !== undefined ? { mapUrl: updates.mapUrl } : {}),
                }));
              }}
            />

            <IonItem lines="inset" style={{ '--padding-start': '0' }}>
              <IonLabel position="stacked">Address</IonLabel>
              <IonInput
                value={locationDraft.address}
                onIonChange={(e) => setLocationDraft((prev) => ({ ...prev, address: e.detail.value || '' }))}
              />
            </IonItem>

            <IonGrid style={{ padding: 0 }}>
              <IonRow>
                <IonCol size="6">
                  <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                    <IonLabel position="stacked">City</IonLabel>
                    <IonInput
                      value={locationDraft.city}
                      onIonChange={(e) => setLocationDraft((prev) => ({ ...prev, city: e.detail.value || '' }))}
                    />
                  </IonItem>
                </IonCol>
                <IonCol size="6">
                  <IonItem lines="inset" style={{ '--padding-start': '0' }}>
                    <IonLabel position="stacked">Pincode</IonLabel>
                    <IonInput
                      value={locationDraft.pincode}
                      onIonChange={(e) => setLocationDraft((prev) => ({ ...prev, pincode: e.detail.value || '' }))}
                    />
                  </IonItem>
                </IonCol>
              </IonRow>
            </IonGrid>

            <IonButton
              expand="block"
              onClick={handleSavePropertyLocation}
              style={{
                '--background': '#326d75',
                '--color': '#ffffff',
                marginTop: '18px',
                height: '46px',
                fontWeight: 800,
              }}
            >
              <IonIcon icon={locationOutline} slot="start" />
              Save Location Pin
            </IonButton>
          </IonContent>
        </IonModal>

        <IonToast
          isOpen={!!toastMessage}
          message={toastMessage || ''}
          duration={3000}
          onDidDismiss={() => setToastMessage(null)}
          color="dark"
        />
      </IonContent>
    </IonPage>
  );
};

export default AdminRooms;

