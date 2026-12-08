import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import GoogleIcon from '@/components/social-icons/GoogleIcon';
import FacebookIcon from '@/components/social-icons/FacebookIcon';
import AppleIcon from '@/components/social-icons/AppleIcon';
import TwitterIcon from '@/components/social-icons/TwitterIcon';
import { T } from '@/i18n/T';

export default function OnboardingScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.heroImage}>
        <Image
          source={require('../../../assets/onboarding/fundo-onboarding.jpg')}
          style={StyleSheet.absoluteFill}
          resizeMode="contain"
        />
      </View>
      <View style={styles.whiteCard}>
        <Text style={styles.title}><T k="está a apenas alguns passos do Rota" /></Text>
        
        <TouchableOpacity
          style={styles.btnLogin}
          onPress={() => router.push('/(auth)/login')}
          testID="onboarding-login"
        >
          <Text style={styles.btnText}><T k="Log In" /></Text>
        </TouchableOpacity>

        <Text style={styles.dividerText}><T k="Ou continue com" /></Text>

        <View style={styles.socialContainer}>
          <TouchableOpacity style={styles.socialBox}>
            <GoogleIcon color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.socialBox}>
            <FacebookIcon color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.socialBox}>
            <AppleIcon color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.socialBox}>
            <TwitterIcon color="#fff" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.signupLink}
          onPress={() => router.push('/(auth)/cadastro')}
          testID="onboarding-cadastro"
          accessibilityRole="link"
        >
          <Text style={styles.signupText}>
            <T k="Não tem uma conta?" /> <Text style={styles.signupTextBold}><T k="Cadastre-se" /></Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  heroImage: {
    flex: 0.65,
    backgroundColor: '#ff9a00',
    overflow: 'hidden',
  },
  whiteCard: {
    flex: 0.4,
    backgroundColor: '#0F0F0F',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    marginTop: -20,
    justifyContent: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 24,
    textAlign: 'center',
  },
  btnLogin: {
    borderWidth: 2,
    borderColor: '#FF743D',
    backgroundColor: 'transparent',
    height: 60,
    borderRadius: 31,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  btnText: {
    color: '#FF743D',
    fontSize: 16,
    fontWeight: '700',
  },
  dividerText: {
    color: '#D9D9D9',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  signupLink: {
    marginTop: 20,
    alignSelf: 'center',
  },
  signupText: {
    color: '#fff',
    fontSize: 14,
  },
  signupTextBold: {
    fontWeight: '700',
  },
  socialContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  socialBox: {
    width: 58,
    height: 58,
    backgroundColor: '#262626',
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
