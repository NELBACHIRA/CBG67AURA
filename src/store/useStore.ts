import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase } from '../lib/supabase';

export type TournamentType = 'knockout' | 'league';
export type MatchStatus = 'pending' | 'live' | 'finished';

export interface Team {
  id: string;
  name: string;
  logo: string;
}

export interface Match {
  id: string;
  tournamentId: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  status: MatchStatus;
  date: string;
  round: number;
  matchOrder: number;
  nextMatchId?: string;
  isLeg2?: boolean;
}

export interface Prize {
  id: string;
  rank: string;
  reward: string;
}

export interface Tournament {
  id: string;
  name: string;
  type: TournamentType;
  teams: string[];
  matches: string[];
  status: 'active' | 'finished';
  createdAt: string;
  isDoubleLeg: boolean;
  prizes: Prize[];
  penalties: Record<string, number>;
}

interface AppState {
  tournaments: Tournament[];
  teams: Team[];
  matches: Match[];
  isAdmin: boolean;
  isSyncing: boolean;
  syncError: string | null;
  login: (password: string) => boolean;
  logout: () => void;
  
  fetchFromSupabase: () => Promise<void>;
  saveToSupabase: () => Promise<void>;
  
  addTeam: (name: string, logo: string) => void;
  removeTeam: (id: string) => void;
  createTournament: (name: string, type: TournamentType, teamIds: string[], isDoubleLeg: boolean) => void;
  updateMatch: (matchId: string, updates: Partial<Match>) => void;
  updateTournament: (id: string, updates: Partial<Tournament>) => void;
  deleteTournament: (id: string) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      tournaments: [],
      teams: [
        { id: '1', name: 'ROSE', logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=ROSE' },
        { id: '2', name: 'Skull', logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=Skull' },
        { id: '3', name: 'Akatsuki', logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=Akatsuki' },
        { id: '4', name: 'Palmeiras', logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=Palmeiras' },
        { id: '5', name: 'Ghosts', logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=Ghosts' },
        { id: '6', name: 'Imperio Solara', logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=Solara' },
        { id: '7', name: 'Wings', logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=Wings' },
        { id: '8', name: 'Donkshot', logo: 'https://api.dicebear.com/7.x/identicon/svg?seed=Donkshot' },
      ],
      matches: [],
      isAdmin: false,
      isSyncing: false,
      syncError: null,

      fetchFromSupabase: async () => {
        set({ isSyncing: true, syncError: null });
        try {
          const { data, error } = await supabase.from('site_data').select('content').eq('id', 'main').maybeSingle();
          if (error) throw error;
          if (data) {
            set({ 
              tournaments: data.content.tournaments || [],
              teams: data.content.teams || [],
              matches: data.content.matches || []
            });
          }
        } catch (e: any) { 
          console.error('Erro ao carregar do Supabase:', e);
          set({ syncError: 'Erro de conexão: Verifique se você criou a tabela SQL no Supabase.' });
        }
        set({ isSyncing: false });
      },

      saveToSupabase: async () => {
        set({ isSyncing: true, syncError: null });
        const { tournaments, teams, matches } = get();
        try {
          const { error } = await supabase.from('site_data').upsert({ 
            id: 'main', 
            content: { tournaments, teams, matches } 
          });
          if (error) throw error;
        } catch (e: any) { 
          console.error('Erro ao salvar no Supabase:', e);
          set({ syncError: 'Erro ao salvar: Verifique a tabela SQL no Supabase.' });
        }
        set({ isSyncing: false });
      },

      login: (password: string) => {
        if (password === 'jackson67_14') {
          set({ isAdmin: true });
          return true;
        }
        return false;
      },
      logout: () => set({ isAdmin: false }),

      addTeam: (name, logo) => {
        set((state) => ({ teams: [...state.teams, { id: crypto.randomUUID(), name, logo }] }));
        get().saveToSupabase();
      },

      removeTeam: (id) => {
        set((state) => ({ teams: state.teams.filter(t => t.id !== id) }));
        get().saveToSupabase();
      },

      createTournament: (name, type, teamIds, isDoubleLeg) => {
        const tournamentId = crypto.randomUUID();
        const matches: Match[] = [];
        
        if (type === 'league') {
          for (let i = 0; i < teamIds.length; i++) {
            for (let j = i + 1; j < teamIds.length; j++) {
              matches.push({
                id: crypto.randomUUID(), tournamentId, homeTeamId: teamIds[i], awayTeamId: teamIds[j],
                homeScore: 0, awayScore: 0, status: 'pending', date: new Date().toISOString(), round: 1, matchOrder: matches.length
              });
            }
          }
        } else {
          const numTeams = teamIds.length;
          const is16Teams = numTeams > 8;
          
          const finalMatch: Match = {
            id: crypto.randomUUID(), tournamentId, homeTeamId: '', awayTeamId: '', homeScore: 0, awayScore: 0, status: 'pending', date: new Date().toISOString(), round: 4, matchOrder: 0
          };

          const semis: Match[] = [
            { id: crypto.randomUUID(), tournamentId, homeTeamId: '', awayTeamId: '', homeScore: 0, awayScore: 0, status: 'pending', date: new Date().toISOString(), round: 3, matchOrder: 0, nextMatchId: finalMatch.id },
            { id: crypto.randomUUID(), tournamentId, homeTeamId: '', awayTeamId: '', homeScore: 0, awayScore: 0, status: 'pending', date: new Date().toISOString(), round: 3, matchOrder: 1, nextMatchId: finalMatch.id }
          ];

          const quartas: Match[] = Array.from({ length: 4 }).map((_, i) => ({
            id: crypto.randomUUID(), tournamentId, homeTeamId: '', awayTeamId: '', homeScore: 0, awayScore: 0, status: 'pending', date: new Date().toISOString(), round: 2, matchOrder: i, nextMatchId: semis[Math.floor(i / 2)].id
          }));

          const oitavas: Match[] = is16Teams ? Array.from({ length: 8 }).map((_, i) => ({
            id: crypto.randomUUID(), tournamentId, homeTeamId: teamIds[i * 2] || '', awayTeamId: teamIds[i * 2 + 1] || '',
            homeScore: 0, awayScore: 0, status: 'pending', date: new Date().toISOString(), round: 1, matchOrder: i, nextMatchId: quartas[Math.floor(i / 2)].id
          })) : [];

          if (!is16Teams) {
            quartas.forEach((m, i) => {
              m.homeTeamId = teamIds[i * 2] || '';
              m.awayTeamId = teamIds[i * 2 + 1] || '';
            });
          }
          matches.push(...oitavas, ...quartas, ...semis, finalMatch);
        }

        const newTournament: Tournament = {
          id: tournamentId, name, type, teams: teamIds, matches: matches.map(m => m.id), status: 'active', createdAt: new Date().toISOString(), isDoubleLeg,
          prizes: [
            { id: '1', rank: '1º Lugar', reward: 'A definir' },
            { id: '2', rank: '2º Lugar', reward: 'A definir' },
            { id: '3', rank: '3º Lugar', reward: 'A definir' }
          ],
          penalties: {}
        };

        set((state) => ({
          tournaments: [...state.tournaments, newTournament],
          matches: [...state.matches, ...matches]
        }));
        get().saveToSupabase();
      },

      updateMatch: (matchId, updates) => {
        set((state) => {
          const matches = [...state.matches];
          const matchIndex = matches.findIndex(m => m.id === matchId);
          if (matchIndex === -1) return state;

          const updatedMatch = { ...matches[matchIndex], ...updates };
          matches[matchIndex] = updatedMatch;

          if (updates.status === 'finished' && updatedMatch.nextMatchId) {
            const winnerId = updatedMatch.homeScore > updatedMatch.awayScore ? updatedMatch.homeTeamId : updatedMatch.awayTeamId;
            const nextMatchIndex = matches.findIndex(nm => nm.id === updatedMatch.nextMatchId);
            if (nextMatchIndex !== -1) {
              const isFirstSource = updatedMatch.matchOrder % 2 === 0;
              matches[nextMatchIndex] = { ...matches[nextMatchIndex], [isFirstSource ? 'homeTeamId' : 'awayTeamId']: winnerId };
            }
          }
          return { matches };
        });
        get().saveToSupabase();
      },

      updateTournament: (id, updates) => {
        set((state) => ({
          tournaments: state.tournaments.map(t => t.id === id ? { ...t, ...updates } : t)
        }));
        get().saveToSupabase();
      },

      deleteTournament: (id) => {
        set((state) => ({
          tournaments: state.tournaments.filter(t => t.id !== id),
          matches: state.matches.filter(m => m.tournamentId !== id)
        }));
        get().saveToSupabase();
      }
    }),
    { name: 'pokemon-championship-storage' }
  )
);
