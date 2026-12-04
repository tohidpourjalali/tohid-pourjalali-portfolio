import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { Home } from '@/components/sections/home';
import { About } from '@/components/sections/about';
import { Skills } from '@/components/sections/skills';
import { Contact } from '@/components/sections/contact';
import { Entrance } from '@/components/sections/entrance';
export default function Page() {
  return (
    <>
      <Header />
      <main id="main-content">
        <Home />
        <Entrance>
          <About />
        </Entrance>
        <Entrance>
          <Skills />
        </Entrance>
        <Entrance>
          <Contact />
        </Entrance>
      </main>
      <Footer />
    </>
  );
}
