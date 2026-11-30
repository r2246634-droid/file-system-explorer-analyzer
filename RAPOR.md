# DiskScope — Teknik Rapor

## Mimari

Uygulama üç katmana ayrılır: `src/structures/` temel düğüm, ağaç, kuyruk ve yığını; `src/algorithms/traversal.js` arama ve analizleri; kök dizindeki `app.js`, HTML/CSS arayüzüyle etkileşimleri yönetir. `server.js` yalnızca Node.js yerleşik `http`, `fs` ve `path` modülleriyle statik dosyaları sunar. Üçüncü taraf bağımlılık yoktur.

`FileNode` klasörlerin çocuklarını dizi olarak, ağacın tamamı ise `FileSystemTree.nodes` indeksini `Map` olarak tutar. Düğüm nesneleri parent referansı ve çocuk bağlantılarıyla yolları oluşturur. Dosyaların boyutu doğrudan tutulur; klasör boyutu çocuklarının toplamıdır. Ekleme/silme/taşıma işlemleri etkiyi ebeveyn zincirine ilettiği için boyutlar işlem sonunda anında günceldir. Ağaçtaki id indeksi, yeniden adlandırma ve taşıma sırasında aynı nesne kimliğini korur.

Kuyruk ve yığın tek bağlı düğümler kullanır. Böylece BFS/DFS gezileri ile gezinme geçmişi için gereken temel FIFO/LIFO işlemleri, dizi başından eleman kaydırma maliyeti oluşturmadan gerçekleştirilir.

## Zaman ve alan karmaşıklığı

`N`: alt ağaçtaki düğüm sayısı, `H`: ağaç yüksekliği, `W`: BFS sırasında en geniş seviye.

| İşlem | Zaman | Ek alan |
|---|---:|---:|
| `getPath()` / `getDepth()` | O(H) | O(H) |
| Kuyruğa ekleme/çıkarma, yığına ekleme/çıkarma | O(1) | Her eleman için O(1) |
| Yeni tek düğüm ekleme | O(H) | O(1) |
| Düğüm taşıma | O(H) | O(1) |
| Alt ağaç silme | O(S + H), S silinen düğüm sayısı | O(S) |
| BFS arama | O(N) | O(W) |
| İteratif DFS arama | O(N) | En kötü durumda O(N) |
| Post-order toplam boyut hesabı | O(N) | O(N) |
| Ağaç/uzantı istatistikleri | O(N) | O(E + H), E uzantı türü sayısı |
| En büyük K öğe | O(N log N) | O(N) |

Post-order algoritması klasörleri çocukları ziyaret edildikten sonra işler; dolayısıyla her düğüm bir kez ele alınır. Normal ekleme, silme ve taşıma ise bütün ağacı tekrar taramaz, yalnızca etkilenen ata zincirindeki boyutları günceller. Benchmark tablosu aramayı, post-order hesabı ve ekleme/taşıma işlemini `performance.now()` ile tarayıcıda ölçer.

## Doğrulama

`tests/filesystem.test.js`, Node.js yerleşik `node:test` ve `node:assert/strict` modülleri ile temel düğüm davranışı, boyut tutarlılığı, çevrim engelleme, arama tutarlılığı, istatistikler ve 10.000 düğümlü ölçek senaryosunu kapsar. Tüm testleri çalıştırmak için proje kökünde `node --test` komutunu kullanın.

## Sınırlar ve kararlar

- Bu uygulama gerçek işletim sistemi diskini taramaz; kullanıcı etkileşimi ve analiz, örnek/veri setleri üzerinde bellek içi bir modelde çalışır.
- Yenileme sonrasında yapılan değişiklikler korunmaz; sunucu durum veya dosya yazma API'si sağlamaz.
- Yerel sunucu `127.0.0.1:4174` üzerinde dinler ve proje kökü dışına giden yolları reddeder.
- Ekran, kaydırma gerektirmeyen masaüstü panel düzeni için optimize edilmiştir; dar pencerelerde sağ analiz paneli gizlenir.
