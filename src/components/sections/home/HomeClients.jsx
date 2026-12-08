import Image from "next/image";
import Eyebrow from "@/components/ui/Eyebrow";
import { homeClients } from "@/data/homeClients";

/** A logo's box: its size at 1x (rem, the 1440 design's px / 16), never wider than most of its cell */
const logoBox = ({ width }) => ({ width: `min(${width / 16}rem, 80%)` });

/**
 * Clients (Home chapter 05): a grid of logos drawn in particles. Its lines are borders and nothing
 * fills the cells, so as it comes into view there's only the grid — then the logos come in one by
 * one, row by row (the reveal moves the logos alone). Hovered, a cell fills with the brand blue,
 * its particles settle into the real logo and the client's name appears bottom left (300 ms
 * ease-out). The logos are the proof — no heading, the label only.
 */
export default function HomeClients() {
  return (
    <section aria-labelledby="clients-title" className="section bg-void text-paper">
      <div className="container">
        <Eyebrow as="h2" id="clients-title" data-reveal="fade">
          Clients
        </Eyebrow>

        <ul
          data-reveal="stagger"
          className="mt-stack grid grid-cols-2 border-t border-l border-paper/10 md:mt-section md:grid-cols-4"
        >
          {homeClients.map((client) => (
            <li
              key={client.key}
              className="group relative center aspect-4/3 border-r border-b border-paper/10 transition-colors duration-300 ease-out hover:bg-brand"
            >
              <span data-reveal-item className="relative block" style={logoBox(client)}>
                <Image
                  src={`/images/home/clients/${client.key}-particles.png`}
                  alt={client.name}
                  width={client.width * 2}
                  height={client.height * 2}
                  sizes="(min-width: 48rem) 17rem, 40vw"
                  className="h-auto w-full transition-opacity duration-300 ease-out group-hover:opacity-0"
                />
                <Image
                  src={`/images/home/clients/${client.key}.png`}
                  alt=""
                  width={client.width * 2}
                  height={client.height * 2}
                  sizes="(min-width: 48rem) 17rem, 40vw"
                  className="absolute inset-0 h-auto w-full opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100"
                />
              </span>
              <span
                aria-hidden="true"
                className="absolute bottom-3 left-3 text-label text-paper opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 md:bottom-4 md:left-4"
              >
                {client.name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
