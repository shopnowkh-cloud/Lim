import React, { useState, useEffect, useRef, useCallback } from "react";
import { useGeneratePassword, useCheckStrength, useGetPasswordHistory, getGetPasswordHistoryQueryKey, getGeneratePasswordQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, RefreshCw, Shield, ShieldAlert, ShieldCheck, ShieldAlert as ShieldHalf, Settings2, BarChart2, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";

export default function Home() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [length, setLength] = useState(16);
  const [uppercase, setUppercase] = useState(true);
  const [lowercase, setLowercase] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);

  const [customPassword, setCustomPassword] = useState("");
  const [isCopied, setIsCopied] = useState(false);

  // Generate hook
  const { data: generatedData, refetch: refetchGenerate, isFetching: isGenerating } = useGeneratePassword(
    { length, uppercase, lowercase, numbers, symbols },
    {
      query: {
        enabled: false, // manual trigger
        queryKey: getGeneratePasswordQueryKey({ length, uppercase, lowercase, numbers, symbols })
      }
    }
  );

  // Strength hook
  const checkStrengthMutation = useCheckStrength();

  // History hook
  const { data: historyData } = useGetPasswordHistory({
    query: {
      queryKey: getGetPasswordHistoryQueryKey()
    }
  });

  const displayPassword = customPassword || generatedData?.password || "";
  const displayStrength = checkStrengthMutation.data || generatedData?.strength;

  const handleGenerate = useCallback(() => {
    if (!uppercase && !lowercase && !numbers && !symbols) {
      toast({
        title: "Cannot generate password",
        description: "Please select at least one character type.",
        variant: "destructive"
      });
      return;
    }
    setCustomPassword("");
    refetchGenerate().then(() => {
      queryClient.invalidateQueries({ queryKey: getGetPasswordHistoryQueryKey() });
    });
  }, [uppercase, lowercase, numbers, symbols, refetchGenerate, toast, queryClient]);

  // Initial generate
  const initialized = useRef(false);
  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      handleGenerate();
    }
  }, [handleGenerate]);

  // Handle custom password change
  useEffect(() => {
    if (customPassword) {
      checkStrengthMutation.mutate({ data: { password: customPassword } });
    }
  }, [customPassword]);

  // Keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        handleGenerate();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleGenerate]);

  const handleCopy = async () => {
    if (!displayPassword) return;
    try {
      await navigator.clipboard.writeText(displayPassword);
      setIsCopied(true);
      toast({
        title: "Copied to clipboard",
        description: "Password has been copied to your clipboard.",
      });
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      toast({
        title: "Failed to copy",
        description: "Could not copy password to clipboard.",
        variant: "destructive"
      });
    }
  };

  const getStrengthColor = (strength?: string | { strength: string }) => {
    const s = typeof strength === 'string' ? strength : strength?.strength;
    switch (s) {
      case "weak": return "text-red-500";
      case "fair": return "text-orange-500";
      case "good": return "text-yellow-500";
      case "strong": return "text-emerald-500";
      case "very-strong": return "text-primary";
      default: return "text-muted-foreground";
    }
  };

  const getStrengthBgColor = (strength?: string | { strength: string }) => {
    const s = typeof strength === 'string' ? strength : strength?.strength;
    switch (s) {
      case "weak": return "bg-red-500";
      case "fair": return "bg-orange-500";
      case "good": return "bg-yellow-500";
      case "strong": return "bg-emerald-500";
      case "very-strong": return "bg-primary";
      default: return "bg-muted";
    }
  };

  const getStrengthSegments = (strength?: string | { strength: string }) => {
    const s = typeof strength === 'string' ? strength : strength?.strength;
    switch (s) {
      case "weak": return 1;
      case "fair": return 2;
      case "good": return 3;
      case "strong": return 4;
      case "very-strong": return 5;
      default: return 0;
    }
  };

  const currentStrengthSegments = getStrengthSegments(displayStrength);

  return (
    <div className="min-h-screen w-full bg-background text-foreground font-sans selection:bg-primary/30">
      <div className="max-w-4xl mx-auto px-4 py-12 flex flex-col gap-8">
        
        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
              <Shield className="size-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">PassGen</h1>
              <p className="text-sm text-muted-foreground">Secure password generator</p>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Generator Area */}
          <div className="col-span-1 lg:col-span-2 flex flex-col gap-6">
            
            {/* Display Card */}
            <Card className="border-border/50 shadow-xl overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
              <CardContent className="p-6 sm:p-8 flex flex-col gap-6 relative">
                
                {/* Password Input / Display */}
                <div className="flex flex-col gap-3">
                  <Input
                    type="text"
                    value={displayPassword}
                    onChange={(e) => setCustomPassword(e.target.value)}
                    placeholder="Generate or type a password"
                    className="font-mono text-2xl sm:text-3xl lg:text-4xl h-auto py-6 sm:py-8 px-4 bg-black/40 border-primary/20 focus-visible:ring-primary/50 break-all text-center tracking-wider rounded-xl transition-all shadow-inner"
                    data-testid="input-password"
                  />
                  <Button
                    onClick={handleCopy}
                    disabled={!displayPassword}
                    variant={isCopied ? "default" : "outline"}
                    size="lg"
                    className={`w-full h-12 rounded-xl gap-2 text-base font-semibold transition-all duration-200 ${
                      isCopied
                        ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                        : "border-primary/30 text-primary hover:bg-primary/10 hover:border-primary/60"
                    }`}
                    data-testid="button-copy"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {isCopied ? (
                        <motion.div
                          key="check"
                          className="flex items-center gap-2"
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.8, opacity: 0 }}
                          transition={{ duration: 0.15 }}
                        >
                          <ShieldCheck className="size-5" />
                          Copied!
                        </motion.div>
                      ) : (
                        <motion.div
                          key="copy"
                          className="flex items-center gap-2"
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.8, opacity: 0 }}
                          transition={{ duration: 0.15 }}
                        >
                          <Copy className="size-5" />
                          Copy Password
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Button>
                </div>

                {/* Strength Meter */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-2">
                      <Activity className="size-4" />
                      Strength
                    </span>
                    <span className={`font-semibold capitalize flex items-center gap-2 ${getStrengthColor(displayStrength)}`}>
                      {displayStrength ? (typeof displayStrength === 'string' ? displayStrength : displayStrength.strength).replace('-', ' ') : 'Unknown'}
                      {currentStrengthSegments === 5 && <ShieldCheck className="size-4" />}
                    </span>
                  </div>
                  
                  <div className="flex gap-1.5 h-2">
                    {[1, 2, 3, 4, 5].map((segment) => (
                      <div 
                        key={segment} 
                        className={`flex-1 rounded-full transition-all duration-500 ease-out ${
                          segment <= currentStrengthSegments 
                            ? getStrengthBgColor(displayStrength) 
                            : 'bg-muted'
                        }`}
                      />
                    ))}
                  </div>

                  {typeof displayStrength === 'object' && displayStrength.feedback?.length > 0 && (
                    <div className="text-xs text-muted-foreground mt-2 flex flex-col gap-1">
                      {displayStrength.feedback.map((fb, i) => (
                        <span key={i} className="flex items-start gap-1.5">
                          <ShieldAlert className="size-3.5 shrink-0 mt-0.5" />
                          {fb}
                        </span>
                      ))}
                    </div>
                  )}
                  {typeof displayStrength === 'object' && displayStrength.crackTime && (
                    <div className="text-xs text-muted-foreground">
                      Estimated time to crack: <span className="text-foreground font-mono">{displayStrength.crackTime}</span>
                    </div>
                  )}
                </div>

              </CardContent>
            </Card>

            {/* Controls Card */}
            <Card className="border-border/50">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Settings2 className="size-5 text-primary" />
                  Parameters
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-8">
                
                {/* Length Slider */}
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-base font-medium">Password Length</Label>
                    <span className="font-mono text-xl font-bold text-primary bg-primary/10 px-3 py-1 rounded-md">
                      {length}
                    </span>
                  </div>
                  <Slider 
                    value={[length]} 
                    min={4} 
                    max={128} 
                    step={1} 
                    onValueChange={(val) => setLength(val[0])}
                    className="py-4"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground font-mono">
                    <span>4</span>
                    <span>64</span>
                    <span>128</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="uppercase" className="text-base cursor-pointer">Uppercase</Label>
                      <span className="text-xs text-muted-foreground font-mono">A-Z</span>
                    </div>
                    <Switch id="uppercase" checked={uppercase} onCheckedChange={setUppercase} />
                  </div>
                  
                  <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="lowercase" className="text-base cursor-pointer">Lowercase</Label>
                      <span className="text-xs text-muted-foreground font-mono">a-z</span>
                    </div>
                    <Switch id="lowercase" checked={lowercase} onCheckedChange={setLowercase} />
                  </div>
                  
                  <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="numbers" className="text-base cursor-pointer">Numbers</Label>
                      <span className="text-xs text-muted-foreground font-mono">0-9</span>
                    </div>
                    <Switch id="numbers" checked={numbers} onCheckedChange={setNumbers} />
                  </div>
                  
                  <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="symbols" className="text-base cursor-pointer">Symbols</Label>
                      <span className="text-xs text-muted-foreground font-mono">!@#$%^&*</span>
                    </div>
                    <Switch id="symbols" checked={symbols} onCheckedChange={setSymbols} />
                  </div>
                </div>

                <Button 
                  onClick={handleGenerate} 
                  disabled={isGenerating}
                  size="lg"
                  className="w-full text-lg h-14 rounded-xl gap-2 mt-2 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all font-bold"
                  data-testid="button-generate"
                >
                  <RefreshCw className={`size-5 ${isGenerating ? 'animate-spin' : ''}`} />
                  {isGenerating ? 'Generating...' : 'Generate New Password'}
                </Button>
                <div className="text-center text-xs text-muted-foreground">
                  Press <kbd className="font-mono bg-muted px-1.5 py-0.5 rounded border border-border text-foreground">Space</kbd> or <kbd className="font-mono bg-muted px-1.5 py-0.5 rounded border border-border text-foreground">Enter</kbd> to generate
                </div>
              </CardContent>
            </Card>

          </div>

          {/* Stats Sidebar */}
          <div className="col-span-1 flex flex-col gap-6">
            <Card className="border-border/50 bg-black/20 h-full">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BarChart2 className="size-5 text-primary" />
                  Session Stats
                </CardTitle>
                <CardDescription>Generated in this session</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-6">
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1 p-4 rounded-xl bg-card border border-border/50">
                    <span className="text-xs text-muted-foreground">Total Generated</span>
                    <span className="text-2xl font-bold font-mono text-foreground">
                      {historyData?.totalGenerated || 0}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 p-4 rounded-xl bg-card border border-border/50">
                    <span className="text-xs text-muted-foreground">Avg Length</span>
                    <span className="text-2xl font-bold font-mono text-foreground">
                      {historyData?.avgLength ? Math.round(historyData.avgLength) : 0}
                    </span>
                  </div>
                </div>

                {historyData?.strengthDistribution && (
                  <div className="flex flex-col gap-3">
                    <Label className="text-sm font-medium">Strength Distribution</Label>
                    <div className="flex flex-col gap-2">
                      {[
                        { key: "very-strong", label: "Very Strong", color: "bg-primary" },
                        { key: "strong", label: "Strong", color: "bg-emerald-500" },
                        { key: "good", label: "Good", color: "bg-yellow-500" },
                        { key: "fair", label: "Fair", color: "bg-orange-500" },
                        { key: "weak", label: "Weak", color: "bg-red-500" }
                      ].map((item) => {
                        const count = (historyData.strengthDistribution as any)[item.key] || 0;
                        const total = historyData.totalGenerated || 1;
                        const percentage = Math.round((count / total) * 100);
                        
                        return (
                          <div key={item.key} className="flex items-center gap-3 text-sm">
                            <span className="w-20 shrink-0 text-muted-foreground">{item.label}</span>
                            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                              <motion.div 
                                className={`h-full ${item.color}`} 
                                initial={{ width: 0 }}
                                animate={{ width: `${percentage}%` }}
                                transition={{ duration: 0.5, ease: "easeOut" }}
                              />
                            </div>
                            <span className="w-8 text-right font-mono text-xs">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              </CardContent>
            </Card>
          </div>

        </div>
      </div>
    </div>
  );
}