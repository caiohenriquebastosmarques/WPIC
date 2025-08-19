import React from 'react';
import { View, Text, StyleSheet, Image, Pressable } from 'react-native';

export default function WelcomeScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Image 
        source={require('../../assets/logo.png')} 
        style={styles.logo} 
      />
      <Text style={styles.title}>Bem-vindo ao WPIC!</Text>
      <Text style={styles.subtitle}>Compartilhe suas fotos com o mundo.</Text>
      <Pressable
        style={styles.button}
        onPress={() => navigation.navigate('Photo')}
      >
        <Text style={styles.buttonText}>Acessar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E90FF', // Um tom de azul
  },
  logo: {
    width: 500,
    height: 400,
    marginBottom: 10,
    resizeMode: 'contain',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#fff', // Texto branco para contrastar com o fundo azul
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 40,
    color: '#fff',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  button: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonText: {
    color: '#1E90FF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});