import { Router } from 'express';
import { listSales, createSale, getSale, updateSale, deleteSale } from '../controllers/salesController';
import { autenticar, autorizar } from '../utils/jwt';
import multer from 'multer';

// Configura multer para armazenamento em memória e validação de arquivos
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 }, // 4 MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Apenas arquivos de imagem são permitidos'));
    }
    cb(null, true);
  },
});

const router = Router();

// Lista vendas (qualquer usuário autenticado)
router.get('/', autenticar, listSales);

// Cria venda
router.post('/', autenticar, upload.single('foto'), createSale);

// Detalhe
router.get('/:id', autenticar, getSale);

// Atualiza
router.put('/:id', autenticar, upload.single('foto'), updateSale);

// Exclui
router.delete('/:id', autenticar, deleteSale);

export default router;