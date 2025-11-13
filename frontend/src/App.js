import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from 'antd';
import { AuthProvider } from './contexts/AuthContext';
import AppLayout from './components/Layout/AppLayout';
import LoginPage from './pages/Auth/LoginPage';
import RegisterPage from './pages/Auth/RegisterPage';
import DashboardPage from './pages/Dashboard/DashboardPage';
import DataManagementPage from './pages/Data/DataManagementPage';
import SequenceDetailPage from './pages/Data/SequenceDetailPage';
import PhenotypeDetailPage from './pages/Data/PhenotypeDetailPage';
import SequenceUploadPage from './pages/Data/SequenceUploadPage';
import PhenotypeUploadPage from './pages/Data/PhenotypeUploadPage';
import ModelTrainingConfigPage from './pages/Model/ModelTrainingConfigPage';
import ModelTrainingExecutePage from './pages/Model/ModelTrainingExecutePage';
import ModelDetailPage from './pages/Model/ModelDetailPage';
import ModelManagementPage from './pages/Model/ModelManagementPage';
import PredictionConfigPage from './pages/Prediction/PredictionConfigPage';
import PredictionExecutePage from './pages/Prediction/PredictionExecutePage';
import PredictionResultPage from './pages/Prediction/PredictionResultPage';
import ResultsPage from './pages/Results/ResultsPage';
import TasksPage from './pages/Tasks/TasksPage';
import TaskDetailPage from './pages/Tasks/TaskDetailPage';
import ProfileSettingsPage from './pages/Settings/ProfileSettingsPage';
import NotificationsPage from './pages/Notifications/NotificationsPage';
import ProtectedRoute from './components/Auth/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <Layout style={{ minHeight: '100vh' }}>
        <Routes>
          {/* 公开路由 */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          
          {/* 受保护的路由 */}
          <Route path="/" element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            
            {/* 数据管理路由 */}
            <Route path="data/management" element={<DataManagementPage />} />
            <Route path="data/sequence/:id" element={<SequenceDetailPage />} />
            <Route path="data/phenotype/:id" element={<PhenotypeDetailPage />} />
            <Route path="upload/sequence" element={<SequenceUploadPage />} />
            <Route path="upload/phenotype" element={<PhenotypeUploadPage />} />
            
            {/* 模型管理路由 */}
            <Route path="train/config" element={<ModelTrainingConfigPage />} />
            <Route path="train/execute" element={<ModelTrainingExecutePage />} />
            <Route path="models/management" element={<ModelManagementPage />} />
            <Route path="models/:id" element={<ModelDetailPage />} />
            
            {/* 预测路由 */}
            <Route path="predict/config" element={<PredictionConfigPage />} />
            <Route path="predict/execute" element={<PredictionExecutePage />} />
            <Route path="results/:id" element={<PredictionResultPage />} />
            <Route path="results/management" element={<ResultsPage />} />
            
            {/* 任务管理路由 */}
            <Route path="tasks/center" element={<TasksPage />} />
            <Route path="tasks/:id" element={<TaskDetailPage />} />
            
            {/* 用户设置和通知 */}
            <Route path="settings/profile" element={<ProfileSettingsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            
            {/* 404页面 */}
            <Route path="*" element={<div>页面未找到</div>} />
          </Route>
        </Routes>
      </Layout>
    </AuthProvider>
  );
}

export default App;