# URRT v0.20 — recursive rank lifting and empirical holdouts

Run `python experiments.py` (NumPy, SciPy). The script overwrites the CSV outputs. `run.log` records execution.

## Motivation and scope
A rank-one tree-level fermion matrix plus rank-one radiative corrections is a known flavor model strategy. This laboratory is a real symmetric positive-semidefinite **toy matrix**, not a loop calculation from a gauge-invariant Lagrangian. Its inputs are a normalized hypothetical flavor generator A=diag(q), q_i=sqrt(2)cos(theta+2pi i/3), and a democratic normalized vector v. q are not electric charges. Define Y=vv^T+epsilon (Av)(Av)^T+epsilon^2(A^2v)(A^2v)^T. The resummed control uses Y_ij=v_i v_j/(1-epsilon q_i q_j), valid when epsilon max(q_i^2)<1. Equal generator eigenvalues imply no rank lifting, and two distinct eigenvalues imply rank at most two, by the dimension of the Krylov span. The masses are proportional to eigenvalues by construction (symmetric Dirac mass surrogate), not squared eigenvalues.

For centered q, E[q^2]=1, E[q^4]=3/2 and E[q^3]=cos(3theta)/sqrt(2). Orthogonalizing v, Av, A^2v gives squared norms 1,1, (1/2)sin^2(3theta). Consequently m_mu/m_tau=epsilon+O(epsilon^2), and m_e/m_tau=epsilon^2 sin^2(3theta)/2+O(epsilon^3). This establishes a geometric suppression mechanism in the toy model. At theta=0 an exact degeneracy protects a zero eigenvalue. No dynamical explanation for the value of theta is supplied. The epsilon interpretation as g^2/(16pi^2) is illustrative, not derived.

## Controls
72 evaluations with six discrete angles and six coupling values, in two matrix truncations. 36 asymptotic checks. 12 one-parameter calibrations using the observed muon/tau ratio, tau sets the units, electron withheld from the fit. The 2/9 angle is itself a previously observed empirical lepton conjecture and is not an independent holdout. 44 integer-spacing cases (22 coprime pairs with spacings <=8, two truncations), calibrated using mu/tau; choosing the closest after comparing with the electron is a search, not a prediction. Two inverse fits use both light ratios and are explicitly not predictions. No proton mass is used to determine any of these model parameters. The heavy-sector scale counterexample changes an otherwise unrelated heavy mass and keeps all lepton ratios fixed. It is not a proton calculation.

## Conditional flavor test
Assume a hypothetical heavy vector of mass M couples to the same flavor generator with strength g to left-handed charged leptons, and no competing operators interfere. In the mass basis Q=U^T A U. The coefficient of the LL operator (bar e_L gamma mu_L)(bar e_L gamma e_L) is C=g^2 Q_eμ Q_ee/M^2. In the massless-electron approximation BR=|C|^2/(4 GF^2). Using the SINDRUM bound of 1e-12 gives a conditional lower mediator mass. It is not a generic bound on URRT; the existence of this vector and identification of g with the matrix expansion parameter are extra assumptions. No anomaly cancellation, electroweak embedding or matching is supplied. A different UV completion could yield different results.

## Inputs and references
Representative measured pole masses Me=0.51099895069, Mmu=105.6583755, Mtau=1776.93 MeV (tau central value, not propagated uncertainty). NIST CODATA 2022 https://physics.nist.gov/cuu/Constants/ ; prior tau reference PDG 2025. Target mp/me=1836.152673426. Fermi constant GF=1.1663787e-5 GeV^-2.
- Rank-one radiative flavor model: https://doi.org/10.1103/PhysRevD.106.075020
- Latticised theory-space radiative flavor model: https://link.springer.com/article/10.1007/JHEP07%282026%29147
- Four-lepton EFT rate: https://doi.org/10.1140/epjc/s10052-015-3807-9
- SINDRUM bound: https://doi.org/10.1140/epjc/s10052-025-13742-9

## Conclusion
The rank-lifting toy model supplies a mathematically natural route to hierarchy and an exact zero mass at degeneracy. No observed mass ratio is predicted from independent microscopic inputs. The tested discrete directions do not reproduce the electron mass. A common radiative factor alone fails; fitting two continuous parameters reproduces two light ratios by construction. The baryon scale remains independent. A next viable theory must derive the flavor generator spectrum, loop coefficients and confinement scale together and satisfy flavor constraints.
