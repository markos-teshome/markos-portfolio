from rest_framework import serializers

from .models import ContactMessage


class ContactSerializer(serializers.Serializer):
    """The same limits as the form in frontend/src/services/contact.ts."""

    name = serializers.CharField(min_length=2, max_length=100)
    email = serializers.EmailField(max_length=254)
    inquiryType = serializers.ChoiceField(choices=ContactMessage.InquiryType.values, source="inquiry_type")
    subject = serializers.CharField(min_length=3, max_length=150)
    message = serializers.CharField(min_length=20, max_length=3000)
    # Hidden from people on the website. Only automated senders fill it in.
    website = serializers.CharField(required=False, allow_blank=True, max_length=200)

    def validate_name(self, value):
        return " ".join(value.split())

    validate_subject = validate_name

    def validate_website(self, value):
        if value:
            raise serializers.ValidationError("This message was not accepted.")
        return value
