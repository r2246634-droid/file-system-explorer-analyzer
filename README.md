# DiskScope

Saf HTML5, CSS3 ve ES6+ JavaScript ile hazırlanmış, tarayıcı belleğinde çalışan dosya sistemi gezgini ve disk kullanım analizcisi. Harici çalışma zamanı kütüphanesi, framework veya paket kurulumu gerekmez.

## Başlatma

Gereksinim: Node.js 18 veya üzeri.

```powershell
node --test
node server.js
```

Tarayıcıda `http://127.0.0.1:4174` adresini açın. Sunucu yalnızca yerel geri döngü adresini dinler. Veriler tarayıcı belleğinde tutulur; sayfayı yenilemek örnek/veri setini yeniden yükler.

## Özellikler

- N-ary ağaçta gezinme, iç içe klasör boyutlarını anlık hesaplama ve yol/derinlik bulma.
- Bağlı düğümlerle sıfırdan yazılmış FIFO kuyruk ve LIFO yığın.
- BFS/DFS arama ve traversal sırası, post-order boyut hesabı, uzantı istatistikleri ve büyük öğe listesi.
- Dosya/klasör oluşturma, yeniden adlandırma, taşıma (döngü koruması) ve silme.
- Örnek, 100 ve 10.000 düğümlü veri setleri ile tarayıcı içi performans laboratuvarı.

## Proje yapısı

```text
app.js
index.html
styles.css
server.js
src/
  algorithms/traversal.js
  structures/
    FileNode.js
    FileSystemTree.js
    CustomQueue.js
    CustomStack.js
tests/filesystem.test.js
RAPOR.md
```

Uygulama tarafındaki yapılar IIFE tabanlı UMD biçiminde tanımlanmıştır: aynı kaynak dosyaları tarayıcıda global ad alanına, Node.js testlerinde ise `module.exports` üzerinden sunulur.

## Kullanım ipuçları

- Arama alanına dosya adı yazın, `.pdf` biçiminde uzantı belirtin veya `>10MB` gibi minimum boyut filtresi girin.
- Arama modunu BFS/DFS olarak seçebilirsiniz. Sonuç yoluna tıklamak ilgili klasörü açar.
- Taşıma işleminde hedef klasör, taşınan klasörün alt ağacından seçilemez.
- Sağ panelde traversal sırasını animasyonla izleyin ve benchmark'ı çalıştırarak işlemleri karşılaştırın.

Karmaşıklıklar ve tasarım kararları için [RAPOR.md](./RAPOR.md) dosyasına bakın.
