import { create } from 'zustand';
import type { AccelerationPoint, GaitAnalysis, RunRecord, UserProfile } from '../types';

interface GaitState {
  isRecording: boolean;
  accelerationData: AccelerationPoint[];
  currentAnalysis: GaitAnalysis | null;
  runHistory: RunRecord[];
  userProfile: UserProfile | null;
  isLoading: boolean;
  error: string | null;
  recordingStartTime: number | null;
  sampleRate: number;
  
  startRecording: () => void;
  stopRecording: () => Promise<void>;
  addAccelerationData: (data: AccelerationPoint) => void;
  setCurrentAnalysis: (analysis: GaitAnalysis) => void;
  loadRunHistory: () => Promise<void>;
  loadUserProfile: () => Promise<void>;
  updateUserProfile: (profile: Partial<UserProfile>) => Promise<void>;
  loadDemoAnalysis: () => Promise<void>;
  clearData: () => void;
  setError: (error: string | null) => void;
}

const API_BASE = '/api';

export const useGaitStore = create<GaitState>((set, get) => ({
  isRecording: false,
  accelerationData: [],
  currentAnalysis: null,
  runHistory: [],
  userProfile: null,
  isLoading: false,
  error: null,
  recordingStartTime: null,
  sampleRate: 50,

  startRecording: () => {
    set({ 
      isRecording: true, 
      accelerationData: [],
      recordingStartTime: Date.now(),
      error: null
    });
  },

  stopRecording: async () => {
    const { accelerationData, recordingStartTime, sampleRate } = get();
    
    if (accelerationData.length === 0) {
      set({ isRecording: false, error: 'No data recorded' });
      return;
    }

    set({ isLoading: true });
    const endTime = Date.now();

    try {
      const CHUNK_SIZE = 500;
      const totalChunks = Math.ceil(accelerationData.length / CHUNK_SIZE);

      if (totalChunks > 1) {
        const uploadId = `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        for (let i = 0; i < totalChunks; i++) {
          const start = i * CHUNK_SIZE;
          const end = Math.min(start + CHUNK_SIZE, accelerationData.length);
          const chunk = accelerationData.slice(start, end);

          const chunkResponse = await fetch(`${API_BASE}/runs/chunk`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uploadId,
              chunkIndex: i,
              totalChunks,
              data: chunk,
              startTime: recordingStartTime,
              endTime,
              sampleRate
            })
          });

          const chunkResult = await chunkResponse.json();
          if (!chunkResult.success) {
            throw new Error(`Failed to upload chunk ${i}: ${chunkResult.error}`);
          }
        }

        const finalizeResponse = await fetch(`${API_BASE}/runs/finalize`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uploadId })
        });

        const finalizeResult = await finalizeResponse.json();
        
        if (finalizeResult.success) {
          set({
            isRecording: false,
            isLoading: false,
            currentAnalysis: finalizeResult.data.analysis
          });
        } else {
          throw new Error(finalizeResult.error);
        }
      } else {
        const response = await fetch(`${API_BASE}/runs`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            startTime: recordingStartTime,
            endTime,
            sampleRate,
            accelerationData
          })
        });

        const result = await response.json();
        
        if (result.success) {
          set({
            isRecording: false,
            isLoading: false,
            currentAnalysis: result.data.analysis
          });
        } else {
          throw new Error(result.error);
        }
      }
    } catch (error) {
      set({ 
        isRecording: false, 
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to save run'
      });
    }
  },

  addAccelerationData: (data: AccelerationPoint) => {
    set((state) => ({
      accelerationData: [...state.accelerationData, data]
    }));
  },

  setCurrentAnalysis: (analysis: GaitAnalysis) => {
    set({ currentAnalysis: analysis });
  },

  loadRunHistory: async () => {
    set({ isLoading: true });
    try {
      const response = await fetch(`${API_BASE}/runs`);
      const result = await response.json();
      
      if (result.success) {
        set({ runHistory: result.data, isLoading: false });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      set({ 
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to load history'
      });
    }
  },

  loadUserProfile: async () => {
    try {
      const response = await fetch(`${API_BASE}/user/profile`);
      const result = await response.json();
      
      if (result.success) {
        set({ userProfile: result.data });
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
    }
  },

  updateUserProfile: async (profile: Partial<UserProfile>) => {
    set({ isLoading: true });
    try {
      const response = await fetch(`${API_BASE}/user/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile)
      });

      const result = await response.json();
      
      if (result.success) {
        set({ userProfile: result.data, isLoading: false });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      set({ 
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to update profile'
      });
    }
  },

  loadDemoAnalysis: async () => {
    set({ isLoading: true });
    try {
      const response = await fetch(`${API_BASE}/runs/demo`);
      const result = await response.json();
      
      if (result.success) {
        set({
          currentAnalysis: result.data.analysis,
          accelerationData: result.data.sampleData,
          isLoading: false
        });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      set({ 
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to load demo'
      });
    }
  },

  clearData: () => {
    set({ accelerationData: [], currentAnalysis: null, error: null });
  },

  setError: (error: string | null) => {
    set({ error });
  }
}));
