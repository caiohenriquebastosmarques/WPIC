// Importa as bibliotecas necessárias
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// Inicializa o aplicativo Express
const app = express();
const PORT = 3000;

// --- Configurações ---

// Habilita o CORS para permitir que o front-end acesse esta API
app.use(cors());

// Middleware para servir arquivos estáticos da pasta 'uploads'
// Isso permite que o front-end acesse as imagens via URL (ex: http://localhost:3000/uploads/imagem.jpg)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Garante que o diretório de uploads exista
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

// Simulação de um banco de dados em memória (um array)
// Em uma aplicação real, você usaria um banco de dados como MongoDB, PostgreSQL, etc.
let photosDB = [];

// Configuração do Multer para o upload de arquivos
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/'); // Onde salvar os arquivos
    },
    filename: function (req, file, cb) {
        // Cria um nome de arquivo único para evitar conflitos
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// --- Rotas da API ---

/**
 * Rota GET /photos
 * Retorna a lista de todas as fotos com suas localizações.
 */
app.get('/photos', (req, res) => {
    // Retorna a lista de fotos como JSON
    res.json(photosDB);
});

/**
 * Rota POST /photo
 * Recebe uma nova foto e sua localização.
 * Usa o middleware 'upload.single('photo')' para processar o arquivo.
 */
app.post('/photo', upload.single('photo'), (req, res) => {
    // Verifica se o arquivo e os dados de localização foram enviados
    if (!req.file || !req.body.latitude || !req.body.longitude) {
        return res.status(400).json({ error: 'Dados incompletos. É necessário enviar uma foto e a localização.' });
    }

    // Cria um novo objeto para a foto
    const newPhoto = {
        id: Date.now(), // ID simples baseado no timestamp
        filename: req.file.filename,
        latitude: parseFloat(req.body.latitude),
        longitude: parseFloat(req.body.longitude),
        timestamp: new Date()
    };

    // Adiciona a nova foto ao nosso "banco de dados"
    photosDB.push(newPhoto);

    console.log('Nova foto adicionada:', newPhoto);

    // Retorna os dados da foto recém-criada com status 201 (Created)
    res.status(201).json(newPhoto);
});


// --- Inicia o Servidor ---
app.listen(PORT, () => {
    console.log(`🚀 Servidor GeoPhoto rodando na porta http://localhost:${PORT}`);
});
