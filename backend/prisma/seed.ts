import { PrismaClient, Role, DangerZoneType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding SENTRIYA database...');

  // Clear existing data
  await prisma.auditLog.deleteMany({});
  await prisma.dangerZone.deleteMany({});
  await prisma.evidence.deleteMany({});
  await prisma.locationHistory.deleteMany({});
  await prisma.sosAlert.deleteMany({});
  await prisma.trustedContact.deleteMany({});
  await prisma.childSafety.deleteMany({});
  await prisma.volunteerVerification.deleteMany({});
  await prisma.user.deleteMany({});

  const salt = await bcrypt.genSalt(10);
  const defaultPasswordHash = await bcrypt.hash('SecurePassword123', salt);

  // 1. Create Core Platform Users
  const superAdmin = await prisma.user.create({
    data: {
      name: 'NSK Admin Officer',
      email: 'admin@nskgroups.com',
      phone: '+919999911111',
      passwordHash: defaultPasswordHash,
      role: Role.SUPER_ADMIN,
      pinCode: '0000',
    },
  });

  const policeUser = await prisma.user.create({
    data: {
      name: 'Inspector Rajesh Kumar (Chennai Control Room)',
      email: 'controlroom.police@tn.gov.in',
      phone: '+919884012345',
      passwordHash: defaultPasswordHash,
      role: Role.POLICE_AUTHORITY,
      pinCode: '1122',
    },
  });

  const ngoPartner = await prisma.user.create({
    data: {
      name: 'Asha Sharma (Snehidhi NGO)',
      email: 'asha.sharma@snehidhi.org',
      phone: '+919841098765',
      passwordHash: defaultPasswordHash,
      role: Role.NGO_PARTNER,
      pinCode: '3344',
    },
  });

  const standardUser = await prisma.user.create({
    data: {
      name: 'Priyanka Sen',
      email: 'priyanka@gmail.com',
      phone: '+919876543210',
      passwordHash: defaultPasswordHash,
      role: Role.NORMAL_USER,
      pinCode: '1234',
    },
  });

  const parentUser = await prisma.user.create({
    data: {
      name: 'Anand Sen (Guardian)',
      email: 'anand.sen@gmail.com',
      phone: '+919444054321',
      passwordHash: defaultPasswordHash,
      role: Role.PARENT_GUARDIAN,
      pinCode: '4321',
    },
  });

  const volunteerUser = await prisma.user.create({
    data: {
      name: 'Karthik Raja (Rescue Volunteer)',
      email: 'karthik.raja@gmail.com',
      phone: '+919500099887',
      passwordHash: defaultPasswordHash,
      role: Role.COMMUNITY_VOLUNTEER,
      pinCode: '5566',
    },
  });

  // Create Volunteer Verification Info
  await prisma.volunteerVerification.create({
    data: {
      userId: volunteerUser.id,
      idProofUrl: 'https://shield-uploads.nskgroups.com/proofs/id_karthik.pdf',
      isVerified: true,
      currentLat: 13.0835,
      currentLng: 80.2715,
      isActiveNow: true,
    },
  });

  // 2. Create Trusted Contacts
  await prisma.trustedContact.create({
    data: {
      userId: standardUser.id,
      contactUserId: parentUser.id,
      name: 'Anand Sen (Father)',
      phone: '+919444054321',
      priorityOrder: 1,
      notifyOnSOS: true,
      allowLiveTrack: true,
    },
  });

  // 3. Create Child profile pairing
  await prisma.childSafety.create({
    data: {
      name: 'Diya Sen (School Kid)',
      pairingCode: 'KID-992-123',
      parentId: parentUser.id,
      geofenceLat: 13.0844,
      geofenceLng: 80.2730,
      geofenceRadius: 300,
    },
  });

  // 4. Create Pre-configured Danger / Safe Zones (Chennai Area)
  await prisma.dangerZone.createMany({
    data: [
      {
        name: 'Dark Stretch (Near Central Subway)',
        description: 'Streetlights out. Repeated stalking incidents reported between 9 PM and midnight.',
        latitude: 13.0815,
        longitude: 80.2735,
        radius: 120,
        riskScore: 8.2,
        type: DangerZoneType.UNLIT_STREET,
        isApproved: true,
      },
      {
        name: 'Crowded Metro Junction Spot',
        description: 'Frequent reports of bag picking and physical harassment near exits.',
        latitude: 13.0732,
        longitude: 80.2605,
        radius: 150,
        riskScore: 6.9,
        type: DangerZoneType.HARASSMENT_HOTSPOT,
        isApproved: true,
      },
      {
        name: 'Mount Road Safe Zone Hub',
        description: 'Vetted safe zone. Regular police patrol vehicles parked here. 24/7 CCTV surveillance.',
        latitude: 13.0601,
        longitude: 80.2520,
        radius: 200,
        riskScore: 1.2,
        type: DangerZoneType.SAFE_ZONE,
        isApproved: true,
      },
      {
        name: 'School Crossing Safety Zone',
        description: 'Active speed cameras and school child safety volunteers during 8 AM - 4 PM.',
        latitude: 13.0844,
        longitude: 80.2730,
        radius: 250,
        riskScore: 2.0,
        type: DangerZoneType.SCHOOL_ZONE,
        isApproved: true,
      },
    ],
  });

  // 5. Create active mock SOS Alert
  const activeSOS = await prisma.sosAlert.create({
    data: {
      victimId: standardUser.id,
      startLatitude: 13.0827,
      startLongitude: 80.2707,
      currentLatitude: 13.0831,
      currentLongitude: 80.2710,
      silentMode: false,
      triggerSource: 'VOICE_PHRASE',
    },
  });

  // Add history to mock alert
  await prisma.locationHistory.createMany({
    data: [
      {
        alertId: activeSOS.id,
        latitude: 13.0827,
        longitude: 80.2707,
        speed: 1.2,
      },
      {
        alertId: activeSOS.id,
        latitude: 13.0829,
        longitude: 80.2708,
        speed: 3.5,
      },
      {
        alertId: activeSOS.id,
        latitude: 13.0831,
        longitude: 80.2710,
        speed: 4.8,
      },
    ],
  });

  // Add encrypted evidence record
  await prisma.evidence.create({
    data: {
      alertId: activeSOS.id,
      type: 'AUDIO',
      fileUrl: 'https://shield-uploads.nskgroups.com/evidence/audio_rec_001.enc',
      fileHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      encryptedKey: 'rsa_encrypted_aes_envelope_key_sample',
      gpsLatitude: 13.0831,
      gpsLongitude: 80.2710,
      capturedAt: new Date(),
    },
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding DB:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

