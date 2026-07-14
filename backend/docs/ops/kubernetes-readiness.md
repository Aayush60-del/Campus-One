# Kubernetes Readiness

The project includes base manifests under `k8s/base` for future Kubernetes deployment.

## Included

- Deployment with readiness/liveness probes.
- ClusterIP service.
- Example ConfigMap.
- Example Secret.

## Apply Example

```bash
kubectl apply -f k8s/base/configmap.example.yaml
kubectl apply -f k8s/base/secret.example.yaml
kubectl apply -f k8s/base/deployment.yaml
kubectl apply -f k8s/base/service.yaml
```

For production, replace example secrets with sealed secrets, External Secrets Operator, or your cloud provider secret manager.
