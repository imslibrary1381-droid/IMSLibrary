import Link from "next/link";

export default function About() {
  return (
<main className="min-h-screen bg-white">
      <section className="bg-gray-100 py-20 flex justify-center">
        <div className="w-5xl  text-center space-y-6 px-15">
        <h1 className="text-lg md:text-5xl font-bold">Preserving History through Literature</h1>
        <p className="text-xl leading-relaxed text-gray-600">Our library is dedicated to bringing the rich heritage of Urdu and English literature to the digital age, 
          ensuring that ancient wisdom is just a click away.</p>
            </div>
      </section>

      <section className="py-20 px-4  max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center ">
          <div className="rounded-2xl overflow-hidden shadow-2xl h-[400px]">
          <img src="/pics/homepic4.png" alt="Loading pic" className="w-full h-full object-cover"/>
          </div>
          
          <div className="space-y-6">
          <h1 className="text-3xl text-blue-600 font-bold">Our Vision</h1>
          <p className="text-gray-700 leading-relaxed text-lg">Based in the heart of Faisalabad, Pakistan, our digital library started as a passion project to archive historical narratives. We believe that history should be accessible in the language you speak best.</p>
          <p dir="rtl" className="text-gray-700 leading-relaxed text-lg">ہمارا مقصد اردو ادب اور تاریخ کو محفوظ کرنا ہے تاکہ آنے والی نسلیں اپنی روایات سے جڑی رہیں۔ ہم دنیا بھر کی بہترین کتابوں کا اردو ترجمہ اور تاریخی مقالات فراہم کرتے ہیں۔</p>
          </div>
        </div>
      </section>
      <section className="bg-blue-50 py-20 px-4 ">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <div className="bg-white p-8 rounded-2xl text-center">
            <div className="text-3xl mb-4 text-blue-500 ">🌍</div>
            <h1 className="text-xl font-bold mb-3">Global Reach</h1>
            <p className="text-gray-600">Verified historical data and original manuscripts from global sources.</p>
          </div>
          <div className="bg-white p-8 rounded-2xl  text-center">
            <div className="text-3xl mb-4 text-blue-500">🗣️</div>
            <h1 className="text-xl font-bold mb-3">Cultural Exchange</h1> 
            <p className="text-gray-600">Bridging the gap between English global knowledge and Urdu deep culture.</p> 
          </div>
          <div className="bg-white p-8 rounded-2xl text-center">
            <div className="text-3xl mb-4 text-blue-500">📖</div>
            <h1 className="text-xl font-bold mb-3">Literary Heritage</h1>
            <p className="text-gray-600">Helping students and researchers find rare documents easily.</p>
          </div>
        </div>
      </section>
      <section className="py-20">
        <div className="text-center space-y-6">
          <h1 className="text-2xl font-semibold text-centermb-6">Want to contribute to our library?</h1>
          <Link 
          href="/contact" 
          className="text-blue-600 font-bold hover:underline text-lg"
        >
          Contact our team in Faisalabad &rarr;
        </Link>
        </div>
      </section>
    </main>
  ); }


