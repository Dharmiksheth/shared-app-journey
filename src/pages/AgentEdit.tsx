import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import AgentCreate from "./AgentCreate";

// This component reuses the AgentCreate component but in edit mode
export default function AgentEdit() {
  const { id } = useParams();
  
  // TODO: In a real app, you would fetch the agent data here
  // For now, we'll just reuse the create component
  // You could pass the agent data as props or use a context
  
  return <AgentCreate />;
}