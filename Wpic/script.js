document.addEventListener('DOMContentLoaded', () => {
    const API_URL = 'https://api-mural.onrender.com';
    const mapElement = document.getElementById('map');
    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    const captureBtn = document.getElementById('captureBtn');
    const retakeBtn = document.getElementById('retakeBtn');
    const submitBtn = document.getElementById('submitBtn');
    const postActions = document.getElementById('post-actions');
    const locationStatus = document.getElementById('locationStatus');
    const cameraPermissionMessage = document.getElementById('camera-permission-message');

    let map;
    let userLocation = null;
    let capturedImageBlob = null;
    let stream = null;
    async function initialize() {
        captureBtn.disabled = true;
        try {
            const [location, cameraStream] = await Promise.all([
                getUserLocation(),
                getCameraStream()
            ]);
            userLocation = location;
            stream = cameraStream;
            locationStatus.textContent = `Localização: ${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}`;
            video.srcObject = stream;
            initMap([userLocation.lat, userLocation.lng]);
            fetchPhotos();
            captureBtn.disabled = false;
        } catch (error) {
            console.error("Erro na inicialização:", error);
            if (error.message.includes('câmera')) {
                cameraPermissionMessage.classList.remove('hidden');
                video.classList.add('hidden');
            }
            if (error.message.includes('localização')) {
                locationStatus.textContent = 'Não foi possível obter sua localização.';
            }
            if (!map) {
                initMap([-23.5505, -46.6333]);
                fetchPhotos();
            }
        }
    }
    function getCameraStream() {
        return new Promise(async (resolve, reject) => {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                return reject(new Error('API de câmera não suportada.'));
            }
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                resolve(stream);
            } catch (err) {
                console.error("Erro ao acessar a câmera: ", err);
                reject(new Error('Permissão de câmera negada.'));
            }
        });
    }
    function getUserLocation() {
        return new Promise((resolve, reject) => {
            if (!('geolocation' in navigator)) {
                return reject(new Error('Geolocalização não suportada.'));
            }
            navigator.geolocation.getCurrentPosition(position => {
                resolve({
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                });
            }, error => {
                console.error("Erro ao obter localização: ", error);
                reject(new Error('Permissão de localização negada.'));
            });
        });
    }
    function initMap(coords) {
        map = L.map(mapElement).setView(coords, 15);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);
        L.marker(coords).addTo(map).bindPopup('Sua localização aproximada').openPopup();
    }
    async function fetchPhotos() {
        try {
            const response = await fetch(`${API_URL}/photos`);
            if (!response.ok) throw new Error('Falha ao buscar fotos');
            const photos = await response.json();
            map.eachLayer((layer) => {
                if (layer instanceof L.Marker) {
                    if (userLocation && layer.getLatLng().lat === userLocation.lat && layer.getLatLng().lng === userLocation.lng) return;
                    map.removeLayer(layer);
                }
            });
            photos.forEach(addPhotoToMap);
        } catch (error) {
            console.error('Erro ao carregar fotos:', error);
            showStatusModal('Não foi possível carregar as fotos.', 'error');
        }
    }


    function addPhotoToMap(photo, isNew = false) {

        const cardHTML = `
            <div class="photo-card-marker">
                <img src="${photo.image_url}" alt="Foto do local">
                <p>Postado em:<br>${new Date(photo.created_at).toLocaleDateString('pt-BR')}</p>
            </div>
        `;


        const photoCardIcon = L.divIcon({
            html: cardHTML,
            className: 'leaflet-div-icon-custom',
            iconSize: [150, 150],
            iconAnchor: [75, 75],
        });


        const marker = L.marker([photo.latitude, photo.longitude], { icon: photoCardIcon }).addTo(map);


        if (isNew) {
            map.setView([photo.latitude, photo.longitude], 16);
        }
    }

    // 7. Lógica de Captura da Foto
    captureBtn.addEventListener('click', () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext('2d');
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(blob => {
            capturedImageBlob = blob;
        }, 'image/jpeg', 0.9);
        video.classList.add('hidden');
        canvas.classList.remove('hidden');
        captureBtn.classList.add('hidden');
        postActions.classList.remove('hidden');
        postActions.classList.add('grid');
    });

    // 8. Lógica para Tirar Outra Foto
    retakeBtn.addEventListener('click', () => {
        capturedImageBlob = null;
        video.classList.remove('hidden');
        canvas.classList.add('hidden');
        captureBtn.classList.remove('hidden');
        postActions.classList.add('hidden');
        postActions.classList.remove('grid');
    });

    // 9. Lógica de Envio da Foto
    submitBtn.addEventListener('click', async () => {
        if (!capturedImageBlob || !userLocation) {
            showStatusModal('Nenhuma foto capturada ou localização indisponível.', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('image', capturedImageBlob, `capture-${Date.now()}.jpg`);
        formData.append('latitude', userLocation.lat);
        formData.append('longitude', userLocation.lng);

        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/photo`, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Falha no post da foto: ${errorText}`);
            }

            const newPhoto = await response.json();
            addPhotoToMap(newPhoto, true);

            showStatusModal('Foto postada com sucesso!', 'success');
            retakeBtn.click();

        } catch (error) {
            console.error('Erro no post:', error);
            showStatusModal('Ocorreu um erro ao postar a foto.', 'error');
        } finally {
            setLoading(false);
        }
    });
    function setLoading(isLoading) {
        submitBtn.disabled = isLoading;
        if (isLoading) {
            submitBtn.classList.add('loading');
        } else {
            submitBtn.classList.remove('loading');
        }
    }

    function showStatusModal(message, type) {
        const modal = document.getElementById('status-modal');
        const messageP = document.getElementById('status-message');
        messageP.textContent = message;
        modal.className = `fixed top-5 right-5 bg-white shadow-lg rounded-lg p-4 z-50 transition-transform duration-500 show ${type}`;
        setTimeout(() => {
            modal.classList.remove('show');
        }, 4000);
    }
    initialize();
});
