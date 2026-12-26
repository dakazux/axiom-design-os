# AXIOM Tasarım İşletim Sistemi

[English](README.md), asıl belge odur. Bu sayfa kısa özettir.

Yapay zekâ kodlama ajanları için tasarım skill'leri. Sayfaların yapay zekâdan çıkmış gibi
durmasını engeller ve önce telefon için tasarlar.

1. **Dağıtılan yön.** Kompozisyon, yazı, renk, malzeme ve hareket modelin alışkanlığından
   değil, dışarıdan gelir. Ajan seçtiğini gerekçelendirir.
2. **Parmak için efektler.** Kaydırma, savurma ve basmayla çalışan 14 tarif. Her biri
   dokunmatik girdiyle sınanır, hiçbiri kütüphane istemez.
3. **Ölçen kapılar.** Sayfa gerçek tarayıcıda açılır; sonuç tek puan değil, profildir.
   Sonra biri ekran görüntülerine gerçekten bakar.

## Kurulum

```bash
npx github:dakazux/axiom-design-os init
```

Sonra ajandan bir sayfa iste ya da `/axiom` yaz. Var olan bir sayfayı denetlemek için:

```bash
npx github:dakazux/axiom-design-os gate sayfa.html
```

## Öne çıkan komutlar

| Komut | Ne yapar |
|---|---|
| `gate sayfa.html` | bütün denetimler, tek profil |
| `honesty sayfa.html --report rapor.md` | sahte geri sayım, uydurma stok, gizli "reddet" |
| `listen sayfa.html --do "button:Ekle; press"` | sayfayı görmeden, yalnızca duyarak gezer |
| `color build --brands markalar.json` | çok marka, tek anlam katmanı, her marka için kanıtlı kontrast |
| `tokens guide tokens.css --out tokens.md` | ajanın renk uydurmaması için token rehberi |
| `tokens use tokens.css --src uygulama` | token'lar gerçekten kullanılıyor mu? |

## Superpowers ile karşılaştırma

Kör karşılaştırmada **AXIOM 2.2 kaybetti: altı karardan beşi superpowers'a gitti.** Görevi
tamamlatmada daha iyiydi (9,2'ye 7,5), ilk izlenimde geride kaldı (7,8'e 9,1). Çıkan dersler
2.3 sürümünde; bu sürüm henüz yeniden karşılaştırılmadı. Ayrıntılar:
[docs/benchmark.md](docs/benchmark.md) (İngilizce). İkisi birlikte de kullanılabilir.

## Ne değildir

İyi tasarımın garantisi, hukuki görüş, erişilebilirlik belgesi ya da gerçek telefonda
denemenin yerine geçen bir araç değildir. Denetimler Chromium'da çalışır, iOS Safari
sınanmaz.

Katkı için [CONTRIBUTING.md](CONTRIBUTING.md). En değerli katkı, gösterebildiğin bir
yanlış alarmdır. Lisans: MIT.
