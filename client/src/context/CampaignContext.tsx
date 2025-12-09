import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { Campaign } from '../types';

interface CampaignContextType {
  campaigns: Campaign[];
  currentCampaign: Campaign | null;
  setCurrentCampaign: (campaign: Campaign | null) => void;
  isLoading: boolean;
}

const CampaignContext = createContext<CampaignContextType | undefined>(undefined);

export function CampaignProvider({ children }: { children: ReactNode }) {
  const [currentCampaign, setCurrentCampaign] = useState<Campaign | null>(null);

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['campaigns'],
    queryFn: () => api.getCampaigns(),
  });

  useEffect(() => {
    if (campaigns.length > 0 && !currentCampaign) {
      setCurrentCampaign(campaigns[0]);
    }
  }, [campaigns, currentCampaign]);

  return (
    <CampaignContext.Provider value={{ campaigns, currentCampaign, setCurrentCampaign, isLoading }}>
      {children}
    </CampaignContext.Provider>
  );
}

export function useCampaign() {
  const context = useContext(CampaignContext);
  if (context === undefined) {
    throw new Error('useCampaign must be used within a CampaignProvider');
  }
  return context;
}

