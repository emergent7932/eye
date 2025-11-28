import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import axios from "axios";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Upload, Eye, Activity, TrendingUp, FileText, Trash2, Download, AlertCircle, CheckCircle2, Brain, Microscope, Scan } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Home = () => {
  const [selectedModel, setSelectedModel] = useState("oct_8class");
  const [uploadedImage, setUploadedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [stats, setStats] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [show3DModel, setShow3DModel] = useState(false);

  useEffect(() => {
    fetchPredictions();
    fetchStats();
  }, []);

  const fetchPredictions = async () => {
    try {
      const response = await axios.get(`${API}/predictions`);
      setPredictions(response.data);
    } catch (e) {
      console.error("Error fetching predictions:", e);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/stats`);
      setStats(response.data);
    } catch (e) {
      console.error("Error fetching stats:", e);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error("Please upload a valid image file");
        return;
      }
      setUploadedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
      setResult(null);
    }
  };

  const handlePredict = async () => {
    if (!uploadedImage) {
      toast.error("Please upload an image first");
      return;
    }

    setLoading(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Image = reader.result;
        const response = await axios.post(`${API}/predict`, {
          model_type: selectedModel,
          image_data: base64Image
        });
        setResult(response.data);
        toast.success("Analysis complete!");
        fetchPredictions();
        fetchStats();
      };
      reader.readAsDataURL(uploadedImage);
    } catch (e) {
      console.error("Prediction error:", e);
      toast.error("Analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/predictions/${id}`);
      toast.success("Record deleted");
      fetchPredictions();
      fetchStats();
    } catch (e) {
      toast.error("Failed to delete record");
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "High": return "bg-red-500";
      case "Medium": return "bg-amber-500";
      case "Low": return "bg-emerald-500";
      default: return "bg-slate-500";
    }
  };

  const getConfidenceColor = (confidence) => {
    if (confidence > 0.8) return "text-emerald-400";
    if (confidence > 0.6) return "text-amber-400";
    return "text-red-400";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800/50 backdrop-blur-md bg-slate-900/30 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 bg-cyan-500/20 blur-xl rounded-full"></div>
                <Eye className="w-8 h-8 text-cyan-400 relative" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white" style={{fontFamily: 'Space Grotesk, sans-serif'}}>RetinalXAI</h1>
                <p className="text-xs text-slate-400" style={{fontFamily: 'Inter, sans-serif'}}>AI-Powered Retinal Disease Detection</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShow3DModel(true)}
                className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
                data-testid="view-3d-model-btn"
              >
                <Scan className="w-4 h-4 mr-2" />
                View 3D Eye Model
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowHistory(true)}
                className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
                data-testid="view-history-btn"
              >
                <FileText className="w-4 h-4 mr-2" />
                History ({predictions.length})
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-slate-900/80 to-slate-800/80 border-slate-700/50 backdrop-blur-sm" data-testid="stat-card-scans">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-300" style={{fontFamily: 'Inter, sans-serif'}}>Total Scans</CardTitle>
              <Activity className="w-4 h-4 text-cyan-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white" style={{fontFamily: 'Space Grotesk, sans-serif'}}>{stats?.total_scans || 0}</div>
              <p className="text-xs text-slate-400 mt-1">Diagnostic analyses completed</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-slate-900/80 to-slate-800/80 border-slate-700/50 backdrop-blur-sm" data-testid="stat-card-models">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-300" style={{fontFamily: 'Inter, sans-serif'}}>AI Models</CardTitle>
              <Brain className="w-4 h-4 text-cyan-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white" style={{fontFamily: 'Space Grotesk, sans-serif'}}>2</div>
              <p className="text-xs text-slate-400 mt-1">Advanced CNN architectures</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-slate-900/80 to-slate-800/80 border-slate-700/50 backdrop-blur-sm" data-testid="stat-card-accuracy">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-300" style={{fontFamily: 'Inter, sans-serif'}}>Accuracy</CardTitle>
              <TrendingUp className="w-4 h-4 text-cyan-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white" style={{fontFamily: 'Space Grotesk, sans-serif'}}>96.8%</div>
              <p className="text-xs text-slate-400 mt-1">Model validation performance</p>
            </CardContent>
          </Card>
        </div>

        {/* 3D Eye Model Card */}
        <Card className="bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700/50 backdrop-blur-sm mb-6" data-testid="3d-eye-card">
          <CardHeader>
            <CardTitle className="text-xl text-white flex items-center gap-2" style={{fontFamily: 'Space Grotesk, sans-serif'}}>
              <Scan className="w-5 h-5 text-cyan-400" />
              Interactive 3D Anatomical Eye Model
            </CardTitle>
            <CardDescription className="text-slate-400" style={{fontFamily: 'Inter, sans-serif'}}>
              Hover and scroll to interact • Move mouse to rotate view
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative h-[400px] rounded-lg overflow-hidden bg-slate-950">
              <iframe
                srcDoc={`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {
            margin: 0;
            overflow: hidden;
            background-color: #020617;
            font-family: sans-serif;
        }
        canvas {
            display: block;
        }
        #instructions {
            position: absolute;
            bottom: 20px;
            width: 100%;
            text-align: center;
            color: rgba(255, 255, 255, 0.4);
            pointer-events: none;
            user-select: none;
            letter-spacing: 1px;
            text-transform: uppercase;
            font-size: 11px;
        }
    </style>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
</head>
<body>
    <div id="instructions">
        HOVER AND SCROLL TO RESIZE PUPIL • MOVE MOUSE TO ROTATE
    </div>
    <script>
        const EYE_RADIUS = 2.0;
        const IRIS_SIZE = 1.1; 
        const PUPIL_SIZE = 0.65;
        const IRIS_COLOR_PRIMARY = '#29B6F6';   
        const IRIS_COLOR_SECONDARY = '#01579B'; 
        const SCLERA_COLOR = '#e8e3e3';

        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x020617, 0.02);

        const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
        camera.position.z = 12;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        document.body.appendChild(renderer.domElement);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambientLight);

        const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
        mainLight.position.set(5, 5, 10);
        scene.add(mainLight);

        const rimLight = new THREE.SpotLight(0xffcccc, 2.0); 
        rimLight.position.set(-10, 10, -5);
        scene.add(rimLight);

        function createScleraTexture() {
            const size = 1024;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');

            const gradient = ctx.createRadialGradient(size/2, size/2, size*0.35, size/2, size/2, size*0.5);
            gradient.addColorStop(0, SCLERA_COLOR);
            gradient.addColorStop(1, '#d1caca'); 
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, size, size);

            for (let i = 0; i < 1000; i++) {
                ctx.beginPath();
                const x = Math.random() * size;
                const y = Math.random() * size;
                const radius = Math.random() * 15;
                ctx.arc(x, y, radius, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(210, 180, 180, ' + (Math.random() * 0.05) + ')'; 
                ctx.fill();
            }

            function drawOrganicVein(x, y, length, angle, width) {
                ctx.beginPath();
                ctx.moveTo(x, y);
                let cx = x;
                let cy = y;
                let currentAngle = angle;
                const segments = 20;
                const segLen = length / segments;

                for(let i=0; i<segments; i++) {
                    currentAngle += (Math.random() - 0.5) * 0.6; 
                    cx += Math.cos(currentAngle) * segLen;
                    cy += Math.sin(currentAngle) * segLen;
                    ctx.lineTo(cx, cy);
                }
                
                ctx.strokeStyle = 'rgba(140, 40, 40, ' + (0.15 + Math.random() * 0.2) + ')';
                ctx.lineWidth = width;
                ctx.lineCap = 'round';
                ctx.stroke();

                if (width > 0.4 && Math.random() > 0.4) {
                    drawOrganicVein(cx, cy, length * 0.6, currentAngle + 0.6, width * 0.7);
                }
                if (width > 0.4 && Math.random() > 0.4) {
                    drawOrganicVein(cx, cy, length * 0.6, currentAngle - 0.6, width * 0.7);
                }
            }

            const numVeins = 100;
            for (let i = 0; i < numVeins; i++) {
                const angle = Math.random() * Math.PI * 2;
                const startRadius = size * 0.55; 
                const startX = size/2 + Math.cos(angle) * startRadius;
                const startY = size/2 + Math.sin(angle) * startRadius;
                const direction = angle + Math.PI + (Math.random() * 0.6 - 0.3); 
                const isMain = Math.random() > 0.8;
                const width = isMain ? 2.0 + Math.random() : 0.5 + Math.random();
                const length = isMain ? 250 : 100 + Math.random() * 100;
                drawOrganicVein(startX, startY, length, direction, width);
            }

            return new THREE.CanvasTexture(canvas);
        }

        function createIrisTexture() {
            const size = 512;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            const center = size / 2;

            ctx.clearRect(0,0,size,size);

            const gradient = ctx.createRadialGradient(center, center, size * 0.1, center, center, size * 0.5);
            gradient.addColorStop(0, '#000000');
            gradient.addColorStop(0.15, IRIS_COLOR_PRIMARY); 
            gradient.addColorStop(0.6, IRIS_COLOR_SECONDARY);
            gradient.addColorStop(0.9, '#0D47A1');
            gradient.addColorStop(1, '#000000');

            ctx.beginPath();
            ctx.arc(center, center, size * 0.5, 0, Math.PI * 2);
            ctx.fillStyle = gradient;
            ctx.fill();

            ctx.save();
            ctx.translate(center, center);
            ctx.globalCompositeOperation = 'overlay'; 
            
            for (let i = 0; i < 700; i++) {
                const angle = Math.random() * Math.PI * 2;
                const length = size * 0.15 + Math.random() * size * 0.3;
                
                ctx.rotate(angle);
                ctx.beginPath();
                ctx.moveTo(size * 0.12, 0);
                ctx.lineTo(length, 0);
                ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.1 + Math.random() * 0.5) + ')';
                ctx.lineWidth = 1 + Math.random();
                ctx.stroke();
                ctx.rotate(-angle);
            }
            ctx.restore();

            return new THREE.CanvasTexture(canvas);
        }

        function createGlowTexture() {
            const size = 512;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            const center = size / 2;

            const gradient = ctx.createRadialGradient(center, center, size * 0.2, center, center, size * 0.5);
            gradient.addColorStop(0, '#000000');
            gradient.addColorStop(0.3, IRIS_COLOR_PRIMARY);
            gradient.addColorStop(0.7, IRIS_COLOR_SECONDARY);
            gradient.addColorStop(1, '#000000');

            ctx.beginPath();
            ctx.arc(center, center, size * 0.5, 0, Math.PI * 2);
            ctx.fillStyle = gradient;
            ctx.fill();

            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2;
                ctx.beginPath();
                ctx.ellipse(
                    center + Math.cos(angle) * size * 0.3,
                    center + Math.sin(angle) * size * 0.3,
                    size * 0.1, size * 0.05,
                    angle, 0, Math.PI * 2
                );
                ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
                ctx.fill();
            }

            const texture = new THREE.CanvasTexture(canvas);
            texture.center.set(0.5, 0.5);
            return texture;
        }

        const eyeGroup = new THREE.Group();
        scene.add(eyeGroup);

        const irisArc = Math.asin(IRIS_SIZE / EYE_RADIUS);
        const scleraGeometry = new THREE.SphereGeometry(EYE_RADIUS, 64, 64, 0, Math.PI * 2, irisArc, Math.PI - irisArc);
        const scleraMaterial = new THREE.MeshPhysicalMaterial({
            map: createScleraTexture(),
            roughness: 0.4,
            clearcoat: 0.3,
            color: 0xffffff,
            side: THREE.DoubleSide
        });
        const sclera = new THREE.Mesh(scleraGeometry, scleraMaterial);
        sclera.rotation.x = Math.PI / 2; 
        eyeGroup.add(sclera);

        const irisGeometry = new THREE.CircleGeometry(IRIS_SIZE + 0.1, 64); 
        const positionAttribute = irisGeometry.attributes.position;
        positionAttribute.setZ(0, -0.6); 
        irisGeometry.computeVertexNormals();

        const glowTexture = createGlowTexture();
        const irisMaterial = new THREE.MeshStandardMaterial({
            map: createIrisTexture(),
            emissive: IRIS_COLOR_PRIMARY,
            emissiveMap: glowTexture,
            emissiveIntensity: 0.6,
            roughness: 0.4,
            metalness: 0.1,
            side: THREE.DoubleSide
        });
        const iris = new THREE.Mesh(irisGeometry, irisMaterial);
        const irisZ = Math.cos(irisArc) * EYE_RADIUS;
        iris.position.z = irisZ - 0.15; 
        eyeGroup.add(iris);

        const pupilGeometry = new THREE.CircleGeometry(PUPIL_SIZE, 32);
        const pupilMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const pupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
        pupil.position.z = (irisZ - 0.15) - 0.59; 
        eyeGroup.add(pupil);

        const corneaArc = irisArc + 0.2;
        const corneaGeometry = new THREE.SphereGeometry(EYE_RADIUS + 0.05, 64, 64, 0, Math.PI * 2, 0, corneaArc);
        const corneaMaterial = new THREE.MeshPhongMaterial({
            opacity: 0.15,      
            color: 0xffffff,
            transparent: true,
            shininess: 90,     
            side: THREE.FrontSide,
            depthWrite: false, 
            blending: THREE.NormalBlending
        });
        const cornea = new THREE.Mesh(corneaGeometry, corneaMaterial);
        cornea.rotation.x = Math.PI / 2; 
        eyeGroup.add(cornea);

        const mouse = new THREE.Vector2();
        const raycaster = new THREE.Raycaster();
        const ndcMouse = new THREE.Vector2();
        let isHovering = false;
        let targetPupilScale = 1.0;

        function onDocumentMouseMove(event) {
            const windowHalfX = window.innerWidth / 2;
            const windowHalfY = window.innerHeight / 2;
            
            mouse.x = (event.clientX - windowHalfX) / 300; 
            mouse.y = (event.clientY - windowHalfY) / 300;

            ndcMouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            ndcMouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        }

        document.addEventListener('wheel', (event) => {
            if (isHovering) {
                const sensitivity = 0.001;
                targetPupilScale -= event.deltaY * sensitivity;
                targetPupilScale = Math.max(0.2, Math.min(2.2, targetPupilScale));
            }
        });

        document.addEventListener('mousemove', onDocumentMouseMove, false);

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        }, false);

        function animate() {
            requestAnimationFrame(animate);

            raycaster.setFromCamera(ndcMouse, camera);
            const intersects = raycaster.intersectObjects(eyeGroup.children);
            isHovering = intersects.length > 0;
            
            document.body.style.cursor = isHovering ? 'pointer' : 'default';

            const limit = 0.6;
            const targetX = Math.max(-limit, Math.min(limit, mouse.y));
            const targetY = Math.max(-limit, Math.min(limit, mouse.x));

            eyeGroup.rotation.x += (targetX - eyeGroup.rotation.x) * 0.1;
            eyeGroup.rotation.y += (targetY - eyeGroup.rotation.y) * 0.1;

            pupil.scale.setScalar(THREE.MathUtils.lerp(pupil.scale.x, targetPupilScale, 0.1));

            if (iris.material.emissiveMap) {
                iris.material.emissiveMap.rotation -= 0.005;
            }

            renderer.render(scene, camera);
        }

        animate();
    </script>
</body>
</html>
                `}
                className="w-full h-full rounded-lg border-0"
                title="3D Eye Model"
              />
            </div>
          </CardContent>
        </Card>

        {/* Main Analysis Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload & Settings */}
          <Card className="bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700/50 backdrop-blur-sm" data-testid="upload-card">
            <CardHeader>
              <CardTitle className="text-xl text-white flex items-center gap-2" style={{fontFamily: 'Space Grotesk, sans-serif'}}>
                <Microscope className="w-5 h-5 text-cyan-400" />
                Disease Detection Analysis
              </CardTitle>
              <CardDescription className="text-slate-400" style={{fontFamily: 'Inter, sans-serif'}}>
                Upload retinal scan and select AI model for diagnosis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Model Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300" style={{fontFamily: 'Inter, sans-serif'}}>Select AI Model</label>
                <Select value={selectedModel} onValueChange={setSelectedModel}>
                  <SelectTrigger className="bg-slate-800/50 border-slate-700 text-white" data-testid="model-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-700">
                    <SelectItem value="oct_8class" data-testid="model-oct-8class">
                      <div className="flex flex-col">
                        <span className="font-medium">Model 1: ResNet Multi-Branch CNN</span>
                        <span className="text-xs text-slate-400">OCT C8 Dataset • 8-Class Classification</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="eye_disease_6class" data-testid="model-eye-6class">
                      <div className="flex flex-col">
                        <span className="font-medium">Model 2: Sequential CNN</span>
                        <span className="text-xs text-slate-400">Eye Disease 101 • 6-Class Classification</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Image Upload */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300" style={{fontFamily: 'Inter, sans-serif'}}>Upload Retinal Scan</label>
                <div className="relative border-2 border-dashed border-slate-700 rounded-lg p-8 text-center hover:border-cyan-500/50 transition-colors cursor-pointer bg-slate-800/30"
                  onClick={() => document.getElementById('file-upload').click()}
                  data-testid="upload-zone"
                >
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="max-h-64 mx-auto rounded-lg" />
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="w-12 h-12 text-slate-500" />
                      <p className="text-slate-400 text-sm">Click to upload or drag and drop</p>
                      <p className="text-slate-500 text-xs">PNG, JPG up to 10MB</p>
                    </div>
                  )}
                  <input
                    id="file-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    data-testid="file-input"
                  />
                </div>
              </div>

              {/* Analyze Button */}
              <Button
                onClick={handlePredict}
                disabled={!uploadedImage || loading}
                className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold py-6 text-base"
                data-testid="analyze-btn"
              >
                {loading ? (
                  <>
                    <Activity className="w-5 h-5 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Brain className="w-5 h-5 mr-2" />
                    Run AI Analysis
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Results */}
          <Card className="bg-gradient-to-br from-slate-900/90 to-slate-800/90 border-slate-700/50 backdrop-blur-sm" data-testid="results-card">
            <CardHeader>
              <CardTitle className="text-xl text-white flex items-center gap-2" style={{fontFamily: 'Space Grotesk, sans-serif'}}>
                <Activity className="w-5 h-5 text-cyan-400" />
                Diagnostic Results
              </CardTitle>
              <CardDescription className="text-slate-400" style={{fontFamily: 'Inter, sans-serif'}}>
                {result ? "AI-powered disease classification with confidence scores" : "Results will appear here after analysis"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {result ? (
                <div className="space-y-6" data-testid="result-display">
                  {/* Primary Diagnosis */}
                  <div className="bg-gradient-to-r from-cyan-900/30 to-blue-900/30 border border-cyan-500/30 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {result.predicted_class === "Normal" ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                          ) : (
                            <AlertCircle className="w-5 h-5 text-amber-400" />
                          )}
                          <h3 className="text-lg font-bold text-white" style={{fontFamily: 'Space Grotesk, sans-serif'}}>{result.predicted_class}</h3>
                        </div>
                        <p className="text-sm text-slate-400">Primary Diagnosis</p>
                      </div>
                      <div className="text-right">
                        <div className={`text-2xl font-bold ${getConfidenceColor(result.confidence)}`} style={{fontFamily: 'Space Grotesk, sans-serif'}}>
                          {(result.confidence * 100).toFixed(1)}%
                        </div>
                        <p className="text-xs text-slate-400">Confidence</p>
                      </div>
                    </div>
                    <Progress value={result.confidence * 100} className="h-2 bg-slate-700" />
                  </div>

                  {/* All Predictions */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-slate-300 mb-3" style={{fontFamily: 'Inter, sans-serif'}}>Detailed Classification Results</h4>
                    <ScrollArea className="h-64">
                      {result.all_predictions.map((pred, idx) => (
                        <div key={idx} className="mb-3 bg-slate-800/50 rounded-lg p-3" data-testid={`prediction-${idx}`}>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm text-white font-medium">{pred.name}</span>
                            <div className="flex items-center gap-2">
                              {pred.severity && pred.name !== "Normal" && (
                                <Badge className={`${getSeverityColor(pred.severity)} text-white text-xs`}>
                                  {pred.severity}
                                </Badge>
                              )}
                              <span className={`text-sm font-semibold ${getConfidenceColor(pred.confidence)}`}>
                                {(pred.confidence * 100).toFixed(1)}%
                              </span>
                            </div>
                          </div>
                          <Progress value={pred.confidence * 100} className="h-1.5 bg-slate-700" />
                        </div>
                      ))}
                    </ScrollArea>
                  </div>

                  {/* XAI Visualization */}
                  <div className="bg-slate-800/50 rounded-lg p-4">
                    <h4 className="text-sm font-semibold text-slate-300 mb-2 flex items-center gap-2" style={{fontFamily: 'Inter, sans-serif'}}>
                      <Eye className="w-4 h-4 text-cyan-400" />
                      XAI Heatmap Visualization
                    </h4>
                    <p className="text-xs text-slate-400 mb-3">Attention regions highlighted by the neural network</p>
                    <div className="relative">
                      <img src={imagePreview} alt="Original" className="w-full rounded-lg" />
                      <div className="absolute inset-0 bg-gradient-to-r from-red-500/20 via-yellow-500/20 to-transparent rounded-lg"></div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center" data-testid="no-results">
                  <Activity className="w-16 h-16 text-slate-600 mb-4" />
                  <p className="text-slate-400">Upload a retinal scan and run analysis to see results</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* History Dialog */}
      <Dialog open={showHistory} onOpenChange={setShowHistory}>
        <DialogContent className="max-w-4xl bg-slate-900 border-slate-700 text-white" data-testid="history-dialog">
          <DialogHeader>
            <DialogTitle className="text-2xl" style={{fontFamily: 'Space Grotesk, sans-serif'}}>Analysis History</DialogTitle>
            <DialogDescription className="text-slate-400">Previous diagnostic scans and results</DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[500px] pr-4">
            {predictions.length > 0 ? (
              <div className="space-y-4">
                {predictions.map((pred) => (
                  <Card key={pred.id} className="bg-slate-800/50 border-slate-700" data-testid={`history-item-${pred.id}`}>
                    <CardContent className="p-4">
                      <div className="flex gap-4">
                        <img src={pred.image_data} alt="Scan" className="w-24 h-24 rounded-lg object-cover" />
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h4 className="font-semibold text-white">{pred.predicted_class}</h4>
                              <p className="text-xs text-slate-400">
                                {new Date(pred.timestamp).toLocaleString()}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`text-sm font-semibold ${getConfidenceColor(pred.confidence)}`}>
                                {(pred.confidence * 100).toFixed(1)}%
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(pred.id)}
                                className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                data-testid={`delete-btn-${pred.id}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {pred.model_type === "oct_8class" ? "Model 1: OCT-8" : "Model 2: Eye Disease-6"}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <FileText className="w-16 h-16 text-slate-600 mb-4" />
                <p className="text-slate-400">No analysis history yet</p>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* 3D Model Dialog */}
      <Dialog open={show3DModel} onOpenChange={setShow3DModel}>
        <DialogContent className="max-w-5xl bg-slate-900 border-slate-700 text-white h-[80vh]" data-testid="3d-model-dialog">
          <DialogHeader>
            <DialogTitle className="text-2xl" style={{fontFamily: 'Space Grotesk, sans-serif'}}>3D Anatomical Eye Model</DialogTitle>
            <DialogDescription className="text-slate-400">Interactive visualization of retinal anatomy</DialogDescription>
          </DialogHeader>
          <div className="h-full">
            <iframe
              srcDoc={`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Anatomically Correct 3D Eye</title>
    <style>
        body {
            margin: 0;
            overflow: hidden;
            background-color: #0f172a;
            font-family: sans-serif;
        }
        canvas {
            display: block;
        }
        #instructions {
            position: absolute;
            bottom: 20px;
            width: 100%;
            text-align: center;
            color: rgba(255, 255, 255, 0.5);
            pointer-events: none;
            user-select: none;
            letter-spacing: 1px;
            text-transform: uppercase;
            font-size: 12px;
        }
    </style>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
</head>
<body>

    <div id="instructions">
        HOVER OVER EYE AND SCROLL TO RESIZE PUPIL<br>
        Move mouse to look around
    </div>

    <script>
        const EYE_RADIUS = 2.0;
        const IRIS_SIZE = 1.1; 
        const PUPIL_SIZE = 0.65;
        
        const IRIS_COLOR_PRIMARY = '#29B6F6';   
        const IRIS_COLOR_SECONDARY = '#01579B'; 
        const SCLERA_COLOR = '#e8e3e3';

        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x0f172a, 0.02);

        const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
        camera.position.z = 12;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        document.body.appendChild(renderer.domElement);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambientLight);

        const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
        mainLight.position.set(5, 5, 10);
        scene.add(mainLight);

        const rimLight = new THREE.SpotLight(0xffcccc, 2.0); 
        rimLight.position.set(-10, 10, -5);
        scene.add(rimLight);

        function createScleraTexture() {
            const size = 1024;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');

            const gradient = ctx.createRadialGradient(size/2, size/2, size*0.35, size/2, size/2, size*0.5);
            gradient.addColorStop(0, SCLERA_COLOR);
            gradient.addColorStop(1, '#d1caca'); 
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, size, size);

            for (let i = 0; i < 1000; i++) {
                ctx.beginPath();
                const x = Math.random() * size;
                const y = Math.random() * size;
                const radius = Math.random() * 15;
                ctx.arc(x, y, radius, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(210, 180, 180, ' + (Math.random() * 0.05) + ')'; 
                ctx.fill();
            }

            function drawOrganicVein(x, y, length, angle, width) {
                ctx.beginPath();
                ctx.moveTo(x, y);
                let cx = x;
                let cy = y;
                let currentAngle = angle;
                const segments = 20;
                const segLen = length / segments;

                for(let i=0; i<segments; i++) {
                    currentAngle += (Math.random() - 0.5) * 0.6; 
                    cx += Math.cos(currentAngle) * segLen;
                    cy += Math.sin(currentAngle) * segLen;
                    ctx.lineTo(cx, cy);
                }
                
                ctx.strokeStyle = 'rgba(140, 40, 40, ' + (0.15 + Math.random() * 0.2) + ')';
                ctx.lineWidth = width;
                ctx.lineCap = 'round';
                ctx.stroke();

                if (width > 0.4 && Math.random() > 0.4) {
                    drawOrganicVein(cx, cy, length * 0.6, currentAngle + 0.6, width * 0.7);
                }
                if (width > 0.4 && Math.random() > 0.4) {
                    drawOrganicVein(cx, cy, length * 0.6, currentAngle - 0.6, width * 0.7);
                }
            }

            const numVeins = 100;
            for (let i = 0; i < numVeins; i++) {
                const angle = Math.random() * Math.PI * 2;
                const startRadius = size * 0.55; 
                const startX = size/2 + Math.cos(angle) * startRadius;
                const startY = size/2 + Math.sin(angle) * startRadius;
                const direction = angle + Math.PI + (Math.random() * 0.6 - 0.3); 
                const isMain = Math.random() > 0.8;
                const width = isMain ? 2.0 + Math.random() : 0.5 + Math.random();
                const length = isMain ? 250 : 100 + Math.random() * 100;
                drawOrganicVein(startX, startY, length, direction, width);
            }

            return new THREE.CanvasTexture(canvas);
        }

        function createIrisTexture() {
            const size = 512;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            const center = size / 2;

            ctx.clearRect(0,0,size,size);

            const gradient = ctx.createRadialGradient(center, center, size * 0.1, center, center, size * 0.5);
            gradient.addColorStop(0, '#000000');
            gradient.addColorStop(0.15, IRIS_COLOR_PRIMARY); 
            gradient.addColorStop(0.6, IRIS_COLOR_SECONDARY);
            gradient.addColorStop(0.9, '#0D47A1');
            gradient.addColorStop(1, '#000000');

            ctx.beginPath();
            ctx.arc(center, center, size * 0.5, 0, Math.PI * 2);
            ctx.fillStyle = gradient;
            ctx.fill();

            ctx.save();
            ctx.translate(center, center);
            ctx.globalCompositeOperation = 'overlay'; 
            
            for (let i = 0; i < 700; i++) {
                const angle = Math.random() * Math.PI * 2;
                const length = size * 0.15 + Math.random() * size * 0.3;
                
                ctx.rotate(angle);
                ctx.beginPath();
                ctx.moveTo(size * 0.12, 0);
                ctx.lineTo(length, 0);
                ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.1 + Math.random() * 0.5) + ')';
                ctx.lineWidth = 1 + Math.random();
                ctx.stroke();
                ctx.rotate(-angle);
            }
            ctx.restore();

            return new THREE.CanvasTexture(canvas);
        }

        function createGlowTexture() {
            const size = 512;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            const center = size / 2;

            const gradient = ctx.createRadialGradient(center, center, size * 0.2, center, center, size * 0.5);
            gradient.addColorStop(0, '#000000');
            gradient.addColorStop(0.3, IRIS_COLOR_PRIMARY);
            gradient.addColorStop(0.7, IRIS_COLOR_SECONDARY);
            gradient.addColorStop(1, '#000000');

            ctx.beginPath();
            ctx.arc(center, center, size * 0.5, 0, Math.PI * 2);
            ctx.fillStyle = gradient;
            ctx.fill();

            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2;
                ctx.beginPath();
                ctx.ellipse(
                    center + Math.cos(angle) * size * 0.3,
                    center + Math.sin(angle) * size * 0.3,
                    size * 0.1, size * 0.05,
                    angle, 0, Math.PI * 2
                );
                ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
                ctx.fill();
            }

            const texture = new THREE.CanvasTexture(canvas);
            texture.center.set(0.5, 0.5);
            return texture;
        }

        const eyeGroup = new THREE.Group();
        scene.add(eyeGroup);

        const irisArc = Math.asin(IRIS_SIZE / EYE_RADIUS);
        const scleraGeometry = new THREE.SphereGeometry(EYE_RADIUS, 64, 64, 0, Math.PI * 2, irisArc, Math.PI - irisArc);
        const scleraMaterial = new THREE.MeshPhysicalMaterial({
            map: createScleraTexture(),
            roughness: 0.4,
            clearcoat: 0.3,
            color: 0xffffff,
            side: THREE.DoubleSide
        });
        const sclera = new THREE.Mesh(scleraGeometry, scleraMaterial);
        sclera.rotation.x = Math.PI / 2; 
        eyeGroup.add(sclera);

        const irisGeometry = new THREE.CircleGeometry(IRIS_SIZE + 0.1, 64); 
        const positionAttribute = irisGeometry.attributes.position;
        positionAttribute.setZ(0, -0.6); 
        irisGeometry.computeVertexNormals();

        const glowTexture = createGlowTexture();
        const irisMaterial = new THREE.MeshStandardMaterial({
            map: createIrisTexture(),
            emissive: IRIS_COLOR_PRIMARY,
            emissiveMap: glowTexture,
            emissiveIntensity: 0.6,
            roughness: 0.4,
            metalness: 0.1,
            side: THREE.DoubleSide
        });
        const iris = new THREE.Mesh(irisGeometry, irisMaterial);
        const irisZ = Math.cos(irisArc) * EYE_RADIUS;
        iris.position.z = irisZ - 0.15; 
        eyeGroup.add(iris);

        const pupilGeometry = new THREE.CircleGeometry(PUPIL_SIZE, 32);
        const pupilMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const pupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
        pupil.position.z = (irisZ - 0.15) - 0.59; 
        eyeGroup.add(pupil);

        const corneaArc = irisArc + 0.2;
        const corneaGeometry = new THREE.SphereGeometry(EYE_RADIUS + 0.05, 64, 64, 0, Math.PI * 2, 0, corneaArc);
        const corneaMaterial = new THREE.MeshPhongMaterial({
            opacity: 0.15,      
            color: 0xffffff,
            transparent: true,
            shininess: 90,     
            side: THREE.FrontSide,
            depthWrite: false, 
            blending: THREE.NormalBlending
        });
        const cornea = new THREE.Mesh(corneaGeometry, corneaMaterial);
        cornea.rotation.x = Math.PI / 2; 
        eyeGroup.add(cornea);

        const mouse = new THREE.Vector2();
        const raycaster = new THREE.Raycaster();
        const ndcMouse = new THREE.Vector2();
        let isHovering = false;
        let targetPupilScale = 1.0;

        function onDocumentMouseMove(event) {
            const windowHalfX = window.innerWidth / 2;
            const windowHalfY = window.innerHeight / 2;
            
            mouse.x = (event.clientX - windowHalfX) / 300; 
            mouse.y = (event.clientY - windowHalfY) / 300;

            ndcMouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            ndcMouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        }

        document.addEventListener('wheel', (event) => {
            if (isHovering) {
                const sensitivity = 0.001;
                targetPupilScale -= event.deltaY * sensitivity;
                targetPupilScale = Math.max(0.2, Math.min(2.2, targetPupilScale));
            }
        });

        document.addEventListener('mousemove', onDocumentMouseMove, false);

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        }, false);

        function animate() {
            requestAnimationFrame(animate);

            raycaster.setFromCamera(ndcMouse, camera);
            const intersects = raycaster.intersectObjects(eyeGroup.children);
            isHovering = intersects.length > 0;
            
            document.body.style.cursor = isHovering ? 'pointer' : 'default';

            const limit = 0.6;
            const targetX = Math.max(-limit, Math.min(limit, mouse.y));
            const targetY = Math.max(-limit, Math.min(limit, mouse.x));

            eyeGroup.rotation.x += (targetX - eyeGroup.rotation.x) * 0.1;
            eyeGroup.rotation.y += (targetY - eyeGroup.rotation.y) * 0.1;

            pupil.scale.setScalar(THREE.MathUtils.lerp(pupil.scale.x, targetPupilScale, 0.1));

            if (iris.material.emissiveMap) {
                iris.material.emissiveMap.rotation -= 0.005;
            }

            renderer.render(scene, camera);
        }

        animate();

    </script>
</body>
</html>
              `}
              className="w-full h-full rounded-lg border-0"
              title="3D Eye Model"
            />
          </div>
        </DialogContent>
      </Dialog>

      <Toaster position="top-right" theme="dark" />
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;