from emergentintegrations.llm.chat import LlmChat, UserMessage
import logging
import os
from typing import Optional, Dict, Any

logger = logging.getLogger(__name__)

class ChatService:
    def __init__(self):
        self.api_key = os.getenv('EMERGENT_LLM_KEY')
        if not self.api_key:
            logger.warning("EMERGENT_LLM_KEY not found in environment")
    
    async def get_analysis_summary(self, session_id: str, analysis_data: Dict[str, Any]) -> str:
        """Generate AI summary of analysis results using Gemini"""
        try:
            if not self.api_key:
                return "Hey! I've finished analyzing the area, but I'm having trouble connecting to my AI brain. The data looks interesting though!"
            
            # Create chat instance with conversational tone
            chat = LlmChat(
                api_key=self.api_key,
                session_id=session_id,
                system_message="""You are GeoLens AI, a friendly and knowledgeable geospatial analyst. 
Speak naturally and conversationally, like you're chatting with a colleague. 
Use casual language, show enthusiasm when findings are interesting, and be empathetic when discussing environmental changes.
Avoid robotic phrases like 'Analysis complete' or 'Here are the findings'. Instead, say things like 'Hey, I found something interesting!' or 'Looking at the data, it seems...'
Keep responses concise but engaging (2-4 sentences). Use emojis occasionally when appropriate."""
            ).with_model("gemini", "gemini-2.5-pro")
            
            # Prepare context message
            location = analysis_data.get('location', {}).get('display_name', 'this area')
            change_pct = analysis_data.get('stats', {}).get('change_percentage', 0)
            ndvi_before = analysis_data.get('ndvi', {}).get('before', {}).get('stats', {}).get('mean', 0)
            ndvi_after = analysis_data.get('ndvi', {}).get('after', {}).get('stats', {}).get('mean', 0)
            ndvi_change = ndvi_after - ndvi_before
            dates = analysis_data.get('dates', {})
            
            # Interpret the data in human terms
            if change_pct > 10:
                change_desc = "quite a lot of change"
            elif change_pct > 5:
                change_desc = "moderate changes"
            elif change_pct > 2:
                change_desc = "some noticeable changes"
            else:
                change_desc = "minimal changes"
            
            if ndvi_change > 0.1:
                veg_desc = "vegetation is growing healthier"
            elif ndvi_change > 0.05:
                veg_desc = "vegetation is improving slightly"
            elif ndvi_change < -0.1:
                veg_desc = "vegetation is declining"
            elif ndvi_change < -0.05:
                veg_desc = "vegetation shows some stress"
            else:
                veg_desc = "vegetation is staying pretty stable"
            
            context = f"""I just finished analyzing satellite images of {location} from {dates.get('before')} to {dates.get('after')}.

Here's what I found: There's {change_desc} in the area - about {change_pct:.1f}% of the land looks different now. 
Looking at the greenery, the {veg_desc}.

Give me a friendly 2-3 sentence summary that a normal person (not a scientist) would understand. Focus on what's happening to the area - is it growing, changing, developing? Keep it conversational and relatable."""
            
            user_message = UserMessage(text=context)
            response = await chat.send_message(user_message)
            
            return response if response else "Hmm, I'm having trouble putting my thoughts into words right now. But the analysis ran successfully!"
            
        except Exception as e:
            logger.error(f"Error generating analysis summary: {e}")
            return "Oops! My analysis brain hiccuped. The data's all here though - feel free to ask me anything about it!"
    
    async def chat_with_context(self, session_id: str, user_message: str, context: Optional[Dict] = None) -> str:
        """Chat with user about analysis results"""
        try:
            if not self.api_key:
                return "Hey! I'd love to chat, but I'm having connection issues right now. Let me know if you want to try again!"
            
            # Create chat instance with conversational tone
            system_msg = """You are GeoLens AI, a friendly geospatial analyst who loves talking about Earth observation data. 
Chat naturally like you're having a conversation with a friend who's curious about satellite imagery and environmental changes.
Be enthusiastic, use casual language, and explain complex concepts simply. 
Avoid technical jargon unless asked. Keep responses conversational and engaging (2-4 sentences typically).
Use emojis occasionally when it feels natural. Show genuine interest in what the user is asking."""
            
            if context:
                location = context.get('location', 'this area')
                change_pct = context.get('change_percentage', 0)
                ndvi_before = context.get('ndvi_before', 0)
                ndvi_after = context.get('ndvi_after', 0)
                system_msg += f"\n\nContext: We're looking at {location}. The area changed by {change_pct:.1f}% and vegetation went from NDVI {ndvi_before:.3f} to {ndvi_after:.3f}."
            
            chat = LlmChat(
                api_key=self.api_key,
                session_id=session_id,
                system_message=system_msg
            ).with_model("gemini", "gemini-2.5-pro")
            
            message = UserMessage(text=user_message)
            response = await chat.send_message(message)
            
            return response if response else "Hmm, I'm drawing a blank! Mind rephrasing that?"
            
        except Exception as e:
            logger.error(f"Error in chat: {e}")
            return "Oops, something went sideways on my end! Can you try asking that again?"
