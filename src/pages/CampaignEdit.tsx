import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import CampaignCreate from "./CampaignCreate";

// This component reuses the CampaignCreate component but in edit mode
export default function CampaignEdit() {
  const { id } = useParams();
  
  // TODO: In a real app, you would fetch the campaign data here
  // For now, we'll just reuse the create component
  // You could pass the campaign data as props or use a context
  
  return <CampaignCreate />;
}