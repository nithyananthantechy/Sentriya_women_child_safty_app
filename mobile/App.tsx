import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  TextInput,
  Image,
  Alert,
  StatusBar,
  Vibration,
} from 'react-native';
import { HardwareTriggers } from './src/services/HardwareTriggers';
import { LocationTracker } from './src/services/LocationTracker';

export default function App() {
  // Screens navigation mockup
  const [currentScreen, setCurrentScreen] = useState<'Splash' | 'Onboarding' | 'Login' | 'Dashboard' | 'SOS' | 'ChildMode' | 'Map' | 'FakeCall'>('Splash');
  
  // App States
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSilentMode, setIsSilentMode] = useState(false);
  const [activeAlertId, setActiveAlertId] = useState<string | null>(null);
  const [shakeEnabled, setShakeEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  
  // Form variables
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Handle Splash timeout
  useEffect(() => {
    if (currentScreen === 'Splash') {
      const timer = setTimeout(() => {
        setCurrentScreen('Onboarding');
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [currentScreen]);

  // Activate hardware triggers when dashboard loads
  useEffect(() => {
    if (isAuthenticated) {
      if (shakeEnabled) {
        HardwareTriggers.startShakeDetection(handleSOSActivation);
      } else {
        HardwareTriggers.stopShakeDetection();
      }

      if (voiceEnabled) {
        HardwareTriggers.startVoiceTrigger(
          ['help me', 'emergency', 'காப்பாத்துங்க'],
          'ta-IN',
          (matched) => {
            Alert.alert('Voice Trigger Fired', `Distress keyword "${matched}" detected!`);
            handleSOSActivation();
          }
        );
      } else {
        HardwareTriggers.stopVoiceTrigger();
      }
    }
    return () => {
      HardwareTriggers.stopShakeDetection();
      HardwareTriggers.stopVoiceTrigger();
    };
  }, [isAuthenticated, shakeEnabled, voiceEnabled]);

  const handleLogin = () => {
    setIsAuthenticated(true);
    setCurrentScreen('Dashboard');
  };

  const handleSOSActivation = () => {
    Vibration.vibrate([0, 500, 100, 500]); // Trigger heavy vibration warning
    setActiveAlertId(`alert-session-${Date.now()}`);
    setCurrentScreen('SOS');
    
    // Start tracking location
    LocationTracker.startActiveTracking(`alert-session-${Date.now()}`, (lat, lng) => {
      console.log(`[App.tsx] Live GPS push: ${lat}, ${lng}`);
    });
  };

  const handleSOSDeactivation = (pin: string) => {
    if (pin === '1234') {
      LocationTracker.stopActiveTracking();
      setActiveAlertId(null);
      setCurrentScreen('Dashboard');
      Alert.alert('SOS Resolved', 'Emergency channels deactivated safely.');
    } else {
      Alert.alert('Access Denied', 'Invalid security verification PIN.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F0F12" />
      
      {/* 1. SPLASH SCREEN */}
      {currentScreen === 'Splash' && (
        <View style={styles.centeredContainer}>
          <Text style={styles.brandTitle}>SENTRIYA</Text>
          <Text style={styles.brandSubtitle}>SENTRIYA Safety Platform</Text>
          <View style={styles.loader} />
        </View>
      )}

      {/* 2. ONBOARDING SCREEN */}
      {currentScreen === 'Onboarding' && (
        <View style={styles.contentContainer}>
          <Text style={styles.heading}>Empowering Protection</Text>
          <Text style={styles.description}>
            Instant SOS tracking, tamper-proof recording, and direct lines to police forces and local verified community guides.
          </Text>
          <TouchableOpacity style={styles.primaryButton} onPress={() => setCurrentScreen('Login')}>
            <Text style={styles.primaryButtonText}>Get Started</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 3. LOGIN SCREEN */}
      {currentScreen === 'Login' && (
        <View style={styles.contentContainer}>
          <Text style={styles.heading}>Access Shield</Text>
          <TextInput
            placeholder="Email Address"
            placeholderTextColor="#666"
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />
          <TextInput
            placeholder="Security Password"
            placeholderTextColor="#666"
            secureTextEntry
            style={styles.input}
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity style={styles.primaryButton} onPress={handleLogin}>
            <Text style={styles.primaryButtonText}>Authenticate</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleLogin()}>
            <Text style={styles.linkText}>Emergency Quick Access (Skip Auth)</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 4. DASHBOARD SCREEN */}
      {currentScreen === 'Dashboard' && (
        <ScrollView style={styles.scrollContainer}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>SENTRIYA</Text>
            <Text style={styles.headerGreeting}>Welcome, Priyanka</Text>
          </View>

          {/* MAIN RED ALERT SOS ACTION BUTTON */}
          <TouchableOpacity style={styles.sosButton} onPress={handleSOSActivation}>
            <Text style={styles.sosText}>SOS</Text>
            <Text style={styles.sosSubtext}>One-Tap Emergency Alert</Text>
          </TouchableOpacity>

          <View style={styles.grid}>
            <TouchableOpacity style={styles.gridCard} onPress={() => setCurrentScreen('Map')}>
              <Text style={styles.cardTitle}>Danger Zone Map</Text>
              <Text style={styles.cardDesc}>View unsafe locations near you</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gridCard} onPress={() => setCurrentScreen('ChildMode')}>
              <Text style={styles.cardTitle}>Child Safety Mode</Text>
              <Text style={styles.cardDesc}>Route tracking and geofences</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gridCard} onPress={() => setCurrentScreen('FakeCall')}>
              <Text style={styles.cardTitle}>Fake Call Escape</Text>
              <Text style={styles.cardDesc}>Trigger simulated incoming calls</Text>
            </TouchableOpacity>

            <View style={[styles.gridCard, { opacity: 0.8 }]}>
              <Text style={styles.cardTitle}>Settings & Triggers</Text>
              <Text style={styles.cardDesc}>Shake: {shakeEnabled ? 'ON' : 'OFF'} | Voice: {voiceEnabled ? 'ON' : 'OFF'}</Text>
            </View>
          </View>
        </ScrollView>
      )}

      {/* 5. EMERGENCY ACTIVE SOS SCREEN */}
      {currentScreen === 'SOS' && (
        <SOSScreenView
          isSilent={isSilentMode}
          onToggleSilent={() => setIsSilentMode(!isSilentMode)}
          onDeactivate={handleSOSDeactivation}
        />
      )}

      {/* 6. CHILD SAFETY SCREEN */}
      {currentScreen === 'ChildMode' && (
        <View style={styles.contentContainer}>
          <Text style={styles.heading}>Child Protection Panel</Text>
          <Text style={styles.subheading}>Pair code: KID-992-123</Text>
          <Text style={styles.description}>
            Monitor your daughter's current route to school. Alerts are generated if she wanders away from safe zones.
          </Text>
          <View style={styles.mockGeofenceCard}>
            <Text style={styles.geofenceTitle}>Active Geofence: School Region</Text>
            <Text style={styles.geofenceCoords}>Lat: 13.0844 | Lng: 80.2730 | Radius: 300m</Text>
          </View>
          <TouchableOpacity style={styles.primaryButton} onPress={() => setCurrentScreen('Dashboard')}>
            <Text style={styles.primaryButtonText}>Return to Dashboard</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 7. DANGER ZONES MAP */}
      {currentScreen === 'Map' && (
        <View style={styles.contentContainer}>
          <Text style={styles.heading}>Hazard Heatmap</Text>
          <Text style={styles.description}>
            Viewing reports near Central Station. Red zones indicate high crime risk or poorly lit walkways.
          </Text>
          <View style={styles.mockMapArea}>
            <Text style={styles.mapPin}>📍 Unlit Lane (8.2 Risk Index)</Text>
            <Text style={styles.mapPin}>📍 Subway Junction (6.9 Risk Index)</Text>
          </View>
          <TouchableOpacity style={styles.primaryButton} onPress={() => setCurrentScreen('Dashboard')}>
            <Text style={styles.primaryButtonText}>Return to Dashboard</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 8. FAKE CALL CONFIGURATION */}
      {currentScreen === 'FakeCall' && (
        <View style={styles.contentContainer}>
          <Text style={styles.heading}>Escape Fake Call</Text>
          <Text style={styles.description}>
            Programs an incoming phone call to help you slip away from uncomfortable situations.
          </Text>
          <TouchableOpacity style={styles.primaryButton} onPress={() => {
            Alert.alert('Fake Call Scheduled', 'Incoming call will ring in 5 seconds.');
            setTimeout(() => {
              Alert.alert('📞 Incoming Call...', 'Caller: Father\nAnswer or decline?');
            }, 5000);
            setCurrentScreen('Dashboard');
          }}>
            <Text style={styles.primaryButtonText}>Trigger Call (5s delay)</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.primaryButton, { backgroundColor: '#333', marginTop: 10 }]} onPress={() => setCurrentScreen('Dashboard')}>
            <Text style={styles.primaryButtonText}>Back</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

// SOS ACTIVE STATE COMPONENT
function SOSScreenView({ isSilent, onToggleSilent, onDeactivate }: {
  isSilent: boolean;
  onToggleSilent: () => void;
  onDeactivate: (pin: string) => void;
}) {
  const [pinInput, setPinInput] = useState('');

  return (
    <View style={[styles.sosActiveContainer, isSilent && styles.silentOverlay]}>
      <Text style={styles.sosActiveHeader}>EMERGENCY SOS ACTIVE</Text>
      <Text style={styles.sosActiveSub}>Live coordinates streaming to Police dispatchers and family</Text>
      
      <View style={styles.telemetryCard}>
        <Text style={styles.telemetryText}>🔴 GPS: 13.0827, 80.2707</Text>
        <Text style={styles.telemetryText}>🎤 Evidence Recorder: ACTIVE (128kbps Encrypted)</Text>
      </View>

      <TouchableOpacity style={styles.silentToggle} onPress={onToggleSilent}>
        <Text style={styles.silentToggleText}>{isSilent ? 'Disable Silent SOS' : 'Enable Silent SOS Mode'}</Text>
      </TouchableOpacity>

      <View style={styles.deactivateBox}>
        <Text style={styles.deactivateLabel}>Enter 4-Digit Abort PIN:</Text>
        <TextInput
          style={styles.pinInput}
          secureTextEntry
          keyboardType="numeric"
          maxLength={4}
          value={pinInput}
          onChangeText={setPinInput}
          placeholder="XXXX"
          placeholderTextColor="#666"
        />
        <TouchableOpacity style={styles.deactivateBtn} onPress={() => onDeactivate(pinInput)}>
          <Text style={styles.deactivateBtnText}>Deactivate Alert</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F12',
  },
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  scrollContainer: {
    flex: 1,
    padding: 16,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FF3344',
    letterSpacing: 2,
  },
  brandSubtitle: {
    fontSize: 12,
    color: '#8A8A93',
    marginTop: 8,
    letterSpacing: 1,
  },
  loader: {
    width: 40,
    height: 4,
    backgroundColor: '#FF3344',
    marginTop: 20,
    borderRadius: 2,
  },
  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  subheading: {
    fontSize: 16,
    color: '#FF3344',
    marginBottom: 20,
  },
  description: {
    fontSize: 16,
    color: '#8A8A93',
    lineHeight: 24,
    marginBottom: 30,
  },
  primaryButton: {
    backgroundColor: '#FF3344',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  input: {
    backgroundColor: '#1E1E24',
    color: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    fontSize: 16,
  },
  linkText: {
    color: '#8A8A93',
    textAlign: 'center',
    marginTop: 20,
    textDecorationLine: 'underline',
  },
  header: {
    marginVertical: 20,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF3344',
    letterSpacing: 1,
  },
  headerGreeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 4,
  },
  sosButton: {
    backgroundColor: '#FF3344',
    width: '100%',
    aspectRatio: 1.5,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 10,
    elevation: 8,
    shadowColor: '#FF3344',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
  },
  sosText: {
    fontSize: 48,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  sosSubtext: {
    fontSize: 14,
    color: '#FFFFFF',
    marginTop: 4,
    opacity: 0.9,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  gridCard: {
    backgroundColor: '#1E1E24',
    width: '48%',
    aspectRatio: 1.2,
    borderRadius: 16,
    padding: 16,
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  cardDesc: {
    fontSize: 11,
    color: '#8A8A93',
    marginTop: 4,
  },
  sosActiveContainer: {
    flex: 1,
    backgroundColor: '#3A0F14',
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  silentOverlay: {
    backgroundColor: '#0F0F12', // Silent SOS masks as lockscreen
  },
  sosActiveHeader: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FF3344',
    textAlign: 'center',
    marginBottom: 12,
  },
  sosActiveSub: {
    fontSize: 14,
    color: '#D4C4C6',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 30,
  },
  telemetryCard: {
    backgroundColor: '#4D171C',
    width: '100%',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  telemetryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginVertical: 4,
  },
  silentToggle: {
    borderWidth: 1,
    borderColor: '#FF3344',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginBottom: 40,
  },
  silentToggleText: {
    color: '#FF3344',
    fontWeight: 'bold',
  },
  deactivateBox: {
    backgroundColor: '#1E1E24',
    width: '100%',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  deactivateLabel: {
    color: '#8A8A93',
    fontSize: 14,
    marginBottom: 10,
  },
  pinInput: {
    backgroundColor: '#0F0F12',
    color: '#FFFFFF',
    fontSize: 24,
    textAlign: 'center',
    padding: 12,
    borderRadius: 8,
    width: 120,
    marginBottom: 16,
    letterSpacing: 4,
  },
  deactivateBtn: {
    backgroundColor: '#FF3344',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  deactivateBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  mockGeofenceCard: {
    backgroundColor: '#1E1E24',
    padding: 20,
    borderRadius: 12,
    marginVertical: 20,
  },
  geofenceTitle: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  geofenceCoords: {
    color: '#8A8A93',
    marginTop: 6,
  },
  mockMapArea: {
    backgroundColor: '#15151B',
    aspectRatio: 1.2,
    borderRadius: 16,
    justifyContent: 'center',
    padding: 24,
    marginVertical: 20,
  },
  mapPin: {
    color: '#FF3344',
    fontSize: 15,
    fontWeight: 'bold',
    marginVertical: 8,
  },
});

