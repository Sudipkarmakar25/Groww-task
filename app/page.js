'use client';

import { useState } from 'react';
import DashboardGrid from './Components/DashboardGrid';
import AddWidgetModal from './Components/AddWidgetModal';

export default function Home() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  console.log('Page rendered, isModalOpen:', isModalOpen);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950">
      <div className="max-w-7xl mx-auto">
        <DashboardGrid onAddWidget={() => {
          console.log('Add widget clicked');
          setIsModalOpen(true);
        }} />
      </div>
      
      <AddWidgetModal 
        isOpen={isModalOpen} 
        onClose={() => {
          console.log('Modal closing');
          setIsModalOpen(false);
        }} 
      />
    </div>
  );
}