import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Copy, Code } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const apiEndpoints = [
  {
    method: "POST",
    path: "/api/auth/login",
    description: "Authenticate user and get access token",
    curl: `curl -X POST "${window.location.origin}/api/auth/login" \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "user@example.com",
    "password": "password"
  }'`,
  },
  {
    method: "GET",
    path: "/api/qr-codes",
    description: "Get all QR codes for authenticated user",
    curl: `curl -X GET "${window.location.origin}/api/qr-codes" \\
  -H "Authorization: Bearer YOUR_TOKEN"`,
  },
  {
    method: "POST",
    path: "/api/qr-codes",
    description: "Create a new QR code",
    curl: `curl -X POST "${window.location.origin}/api/qr-codes" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -d '{
    "name": "My QR Code",
    "destinationUrl": "https://example.com",
    "category": "marketing"
  }'`,
  },
  {
    method: "PUT",
    path: "/api/qr-codes/:id",
    description: "Update an existing QR code",
    curl: `curl -X PUT "${window.location.origin}/api/qr-codes/QR_CODE_ID" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -d '{
    "name": "Updated Name",
    "destinationUrl": "https://new-url.com"
  }'`,
  },
  {
    method: "DELETE",
    path: "/api/qr-codes/:id",
    description: "Delete a QR code",
    curl: `curl -X DELETE "${window.location.origin}/api/qr-codes/QR_CODE_ID" \\
  -H "Authorization: Bearer YOUR_TOKEN"`,
  },
  {
    method: "GET",
    path: "/api/analytics/dashboard",
    description: "Get dashboard statistics",
    curl: `curl -X GET "${window.location.origin}/api/analytics/dashboard" \\
  -H "Authorization: Bearer YOUR_TOKEN"`,
  },
  {
    method: "POST",
    path: "/api/activation-keys/use",
    description: "Use an activation key to increase QR code quota",
    curl: `curl -X POST "${window.location.origin}/api/activation-keys/use" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -d '{
    "keyCode": "QR-ABC123-DEF456"
  }'`,
  },
];

export default function APIDocs() {
  const { toast } = useToast();

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "cURL command copied to clipboard",
    });
  };

  const getMethodColor = (method: string) => {
    switch (method) {
      case "GET":
        return "bg-green-100 text-green-800";
      case "POST":
        return "bg-blue-100 text-blue-800";
      case "PUT":
        return "bg-yellow-100 text-yellow-800";
      case "DELETE":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="h-full flex flex-col">
      <Header 
        title="API Documentation" 
        description="Comprehensive API reference with cURL examples for integration." 
      />
      
      <main className="flex-1 overflow-auto p-6">
        <div className="max-w-4xl">
          {/* Authentication Info */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Code className="w-5 h-5" />
                <span>Authentication</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                All API requests (except login/register) require authentication using a Bearer token.
                Include the token in the Authorization header:
              </p>
              <div className="bg-muted rounded-lg p-4">
                <code className="text-sm">Authorization: Bearer YOUR_ACCESS_TOKEN</code>
              </div>
            </CardContent>
          </Card>

          {/* API Endpoints */}
          <div className="space-y-6">
            {apiEndpoints.map((endpoint, index) => (
              <Card key={index}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Badge className={getMethodColor(endpoint.method)}>
                        {endpoint.method}
                      </Badge>
                      <code className="text-sm font-mono">{endpoint.path}</code>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(endpoint.curl)}
                      data-testid={`copy-curl-${index}`}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <p className="text-muted-foreground">{endpoint.description}</p>
                </CardHeader>
                <CardContent>
                  <div className="bg-gray-900 text-gray-100 rounded-lg p-4 overflow-x-auto">
                    <pre className="text-sm whitespace-pre-wrap">
                      <code>{endpoint.curl}</code>
                    </pre>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Response Format */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Response Format</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                All API responses follow a consistent JSON format:
              </p>
              <div className="bg-gray-900 text-gray-100 rounded-lg p-4">
                <pre className="text-sm">
                  <code>{`// Success Response
{
  "data": { ... },
  "message": "Success"
}

// Error Response
{
  "message": "Error description",
  "error": "Detailed error information"
}`}</code>
                </pre>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
