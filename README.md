# Why a spike in electronic states needn’t mean a spike in transport

[Interactive explanation](https://phyous.github.io/hyperkagome-transport/) · [Paper (PDF)](https://phyous.github.io/hyperkagome-transport/paper.pdf) · [Download the research files](https://phyous.github.io/hyperkagome-transport/verification.zip)

In a model crystal, a huge number of electron states crowd together at two energies. The states responsible for the spike move too slowly to produce the same spike in a quantity that helps determine electrical conduction. We calculate its exact limiting value at both energies.

A separate calculation sampled 25,165,824 points. Both calculations start from the same crystal structure. Real conductivity also depends on scattering and other effects outside this model.

**Research draft · 29 December 2026**  
Philip Youssef and GPT 6.3 Astra (AI collaborator). The derivation and draft are AI-assisted. Independent review of the result and its novelty is pending.

## Check the work

- [Reproduction and review guide](research/README.md)
- [Paper source](research/paper/paper.tex) and [archived PDF](research/paper/paper.pdf)
- [Related research](https://arxiv.org/abs/2608.28141v3) — Nasr and Maillard on the hyperkagome lattice

The [download](https://phyous.github.io/hyperkagome-transport/verification.zip) contains the contents of the research directory. Run `shasum -a 256 -c SHA256SUMS` in the extracted folder to check the files before rebuilding.

## Website

[docs](docs) contains the static GitHub Pages site. To preview locally, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and open [localhost](http://127.0.0.1:8000/). The bundled [Newsreader and DM Sans fonts](docs/fonts) include their licenses. The two copies of the bond data are covered by the [original MIT license](research/crystal/study/SOURCE-LICENSE).
