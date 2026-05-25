import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import SearchBar from "../components/SearchBar";
import Features from "../components/Features";
import Recipes from "../components/Recipes";
import Community from "../components/Community";
import CTA from "../components/CTA";
import Footer from "../components/Footer";

export default function Landing() {
  return (
    <div className="min-h-screen bg-cream-100 text-forest-700 overflow-hidden">
      <Navbar />
      <main>
        <Hero />
        <SearchBar />
        <Features />
        <Recipes />
        <Community />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
