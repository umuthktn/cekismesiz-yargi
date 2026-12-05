// 404 sayfası. İstatistik açıksa sayfa görüntülemesi adresin kendisiyle değil, sabit "/404.html" yoluyla sayılır:
// bulunamayan adres kullanıcının yazdığı herhangi bir şey olabilir (kişisel bilgi dahil); o adres hiçbir yere gitmez.
import { sayfaHazirla } from '../components/layout.js';

sayfaHazirla({ sayimYolu: '/404.html' });
