variable "environment" {
  description = "Deployment environment (dev, staging, prod)"
  type        = string
  default     = "dev"
}

variable "app_name" {
  description = "Application name prefix for resources"
  type        = string
  default     = "opsx-sample-store"
}

variable "instance_count" {
  description = "Number of backend instances"
  type        = number
  default     = 2
}

variable "enable_monitoring" {
  description = "Enable cloud monitoring"
  type        = bool
  default     = true
}
