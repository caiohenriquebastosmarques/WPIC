import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Image, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import * as ImagePicker from 'react-native-image-picker';
import * as Location from 'expo-location';
import axios from 'axios';

const API_URL = 'https://api-mural.onrender.com/photo';

export default function PhotoScreen() {
  const [imageUri, setImageUri] = useState(null);
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [status, requestPermission] = Location.useForegroundPermissions();

  useEffect(() => {
    // Solicitar permissão de localização ao carregar a tela
    (async () => {
      await requestPermission();
    })();
  }, []);

  const pickImage = async () => {
    setLoading(true);
    // Capturar a geolocalização
    let currentLocation = null;
    if (status.status !== 'granted') {
      Alert.alert('Permissão de localização negada', 'Por favor, habilite a permissão de localização para usar este recurso.');
      setLoading(false);
      return;
    }
    try {
      currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation);
      console.log('Localização:', currentLocation.coords.latitude, currentLocation.coords.longitude);
    } catch (error) {
      console.error('Erro ao obter localização:', error);
      Alert.alert('Erro', 'Não foi possível obter sua localização. Por favor, tente novamente.');
      setLoading(false);
      return;
    }

    // Abrir a câmera para tirar a foto
    ImagePicker.launchCamera(
      {
        mediaType: 'photo',
        quality: 0.8,
        includeBase64: true,
      },
      (response) => {
        if (response.didCancel) {
          console.log('Seleção de imagem cancelada');
          setLoading(false);
        } else if (response.errorMessage) {
          console.log('Erro do ImagePicker: ', response.errorMessage);
          Alert.alert('Erro', 'Não foi possível tirar a foto. Por favor, tente novamente.');
          setLoading(false);
        } else {
          if (response.assets && response.assets.length > 0) {
            const uri = response.assets[0].uri;
            setImageUri(uri);
            if (currentLocation) {
              uploadPhoto(response.assets[0], currentLocation);
            }
          }
        }
      }
    );
  };

  const uploadPhoto = async (photoAsset, locationData) => {
    setLoading(true);
    const { uri, fileName, type } = photoAsset;

    // Converter a URI da imagem em um Blob para envio
    let imageBlob;
    try {
        const response = await fetch(uri);
        imageBlob = await response.blob();
    } catch (error) {
        console.error('Erro ao converter URI para Blob:', error);
        Alert.alert('Erro', 'Não foi possível processar a imagem. Tente novamente.');
        setLoading(false);
        return;
    }

    // Constrói o corpo da requisição com os dados de localização e imagem
    const formData = new FormData();
    formData.append('image', imageBlob, fileName || 'photo.jpg');
    formData.append('latitude', locationData.coords.latitude.toString());
    formData.append('longitude', locationData.coords.longitude.toString());

    try {
      const response = await axios.post(API_URL, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      console.log('Resposta da API:', response.data);
      Alert.alert('Sucesso!', 'Foto enviada com sucesso para o mural.');
    } catch (error) {
      console.error('Erro ao enviar foto:', error);
      if (error.response) {
        console.error('Dados de erro da resposta:', error.response.data);
      }
      Alert.alert('Erro', 'Ocorreu um erro ao enviar a foto. Por favor, tente novamente.');
    } finally {
      setLoading(false);
      setImageUri(null);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tirar uma Foto</Text>
      {loading ? (
        <ActivityIndicator size="large" color="#fff" />
      ) : (
        <>
          <Pressable
            style={styles.button}
            onPress={pickImage}
          >
            <Text style={styles.buttonText}>Tirar e Enviar Foto</Text>
          </Pressable>
          {imageUri && (
            <View style={styles.previewContainer}>
              <Text style={styles.previewText}>Pré-visualização da Foto:</Text>
              <Image source={{ uri: imageUri }} style={styles.imagePreview} />
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E90FF',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#fff',
  },
  previewContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  previewText: {
    fontSize: 16,
    marginBottom: 10,
    color: '#fff',
  },
  imagePreview: {
    width: 250,
    height: 250,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#ccc',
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